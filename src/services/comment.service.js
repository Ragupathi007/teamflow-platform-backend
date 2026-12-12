import { findIssueById } from '../repositories/issue.repository.js';
import { findProjectMembers, findProjectMembershipByUser } from '../repositories/projectMember.repository.js';
import { addComment, deleteComment, findCommentById, findCommentsByIssueId, updateComment } from '../repositories/comment.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireProjectAccess } from '../utils/authorization.js';
import { dispatchNotifications, recordActivity } from './event.service.js';

const canManageIssueLike = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership?.role)) {
        return true;
    }

    return ['lead', 'admin', 'member'].includes(projectMembership?.role);
};

const canModerateComments = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership?.role)) {
        return true;
    }

    return ['lead', 'admin'].includes(projectMembership?.role);
};

const getIssueAccessContext = async (issueId, requesterId) => {
    const issue = await findIssueById(issueId);

    if (!issue) {
        throw new AppError('Issue not found', 404);
    }

    const { project, workspaceMembership } = await requireProjectAccess(issue.projectId, requesterId, {
        forbiddenMessage: 'You do not have access to this workspace'
    });

    const projectMembership = await findProjectMembershipByUser(project.id, requesterId);

    return { issue, project, workspaceMembership, projectMembership };
};

const getCommentAccessContext = async (commentId, requesterId) => {
    const comment = await findCommentById(commentId);

    if (!comment) {
        throw new AppError('Comment not found', 404);
    }

    const { issue, project, workspaceMembership, projectMembership } = await getIssueAccessContext(comment.issueId, requesterId);

    return { comment, issue, project, workspaceMembership, projectMembership };
};

// Create a comment on an issue
export const createCommentService = async (issueId, requesterId, content) => {
    const { issue, project, workspaceMembership, projectMembership } = await getIssueAccessContext(issueId, requesterId);

    if (!canManageIssueLike(workspaceMembership, projectMembership)) {
        throw new AppError('You do not have permission to comment on this issue', 403);
    }

    const created = await addComment({
        issueId,
        userId: requesterId,
        content
    });

    if (!created) {
        throw new AppError('Comment not found', 404);
    }

    const comment = await findCommentById(created.id);

    if (!comment) {
        throw new AppError('Comment not found', 404);
    }

    const issueKey = `${project.key}-${issue.issueNumber}`;
    const notificationsToSend = [];
    const mentionedUserIds = new Set();

    const mentionMatches = content.match(/@([a-zA-Z0-9._-]+)/g) ?? [];
    if (mentionMatches.length > 0) {
        const mentionTokens = new Set(mentionMatches.map((m) => m.slice(1).toLowerCase()));
        const members = await findProjectMembers(project.id, { limit: 100, offset: 0 });
        for (const member of members) {
            const nameHandle = member.name.trim().toLowerCase().replace(/\s+/g, '');
            const firstToken = member.name.trim().toLowerCase().split(/\s+/)[0];
            const emailPrefix = member.email.split('@')[0]?.toLowerCase();
            if (
                mentionTokens.has(nameHandle) ||
                mentionTokens.has(firstToken) ||
                (emailPrefix && mentionTokens.has(emailPrefix))
            ) {
                mentionedUserIds.add(member.userId);
                notificationsToSend.push({
                    userId: member.userId,
                    type: 'USER_MENTIONED',
                    title: `${comment.authorName} mentioned you on ${issueKey}`,
                    message: `"${content.slice(0, 120)}${content.length > 120 ? '...' : ''}"`,
                    entityType: 'issue',
                    entityId: issue.id
                });
            }
        }
    }

    const watchers = [issue.reporterId, issue.assigneeId].filter(Boolean);
    for (const watcherId of watchers) {
        if (mentionedUserIds.has(watcherId)) continue;
        notificationsToSend.push({
            userId: watcherId,
            type: 'COMMENT_ADDED',
            title: `New comment on ${issueKey}`,
            message: `${comment.authorName} commented on "${issue.title}".`,
            entityType: 'issue',
            entityId: issue.id
        });
    }

    await Promise.all([
        dispatchNotifications(requesterId, notificationsToSend),
        recordActivity({
            actorId: requesterId,
            workspaceId: project.workspaceId,
            projectId: project.id,
            entityType: 'comment',
            entityId: comment.id,
            action: 'COMMENT_ADDED',
            metadata: { issueKey, issueTitle: issue.title }
        })
    ]);

    return comment;
};

// List comments for an issue
export const getCommentsService = async (issueId, requesterId, query = {}) => {
    await getIssueAccessContext(issueId, requesterId);

    return await findCommentsByIssueId(issueId, query);
};

// Update a comment
export const updateCommentService = async (commentId, requesterId, content) => {
    const { comment } = await getCommentAccessContext(commentId, requesterId);

    if (requesterId !== comment.userId) {
        throw new AppError('You do not have permission to update this comment', 403);
    }

    const updated = await updateComment(commentId, content);

    if (!updated) {
        throw new AppError('Comment not found', 404);
    }

    const commentAfterUpdate = await findCommentById(commentId);

    if (!commentAfterUpdate) {
        throw new AppError('Comment not found', 404);
    }

    return commentAfterUpdate;
};

// Delete a comment
export const deleteCommentService = async (commentId, requesterId) => {
    const { comment, workspaceMembership, projectMembership } = await getCommentAccessContext(commentId, requesterId);

    const isAuthor = requesterId === comment.userId;
    const canModerate = canModerateComments(workspaceMembership, projectMembership);

    if (!isAuthor && !canModerate) {
        throw new AppError('You do not have permission to delete this comment', 403);
    }

    const deleted = await deleteComment(commentId);

    if (!deleted) {
        throw new AppError('Comment not found', 404);
    }

    return deleted;
};
