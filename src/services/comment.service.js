import { findIssueById } from '../repositories/issue.repository.js';
import { findProjectMembershipByUser } from '../repositories/projectMember.repository.js';
import { addComment, deleteComment, findCommentById, findCommentsByIssueId, updateComment } from '../repositories/comment.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireProjectAccess } from '../utils/authorization.js';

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
    const { project, workspaceMembership, projectMembership } = await getIssueAccessContext(issueId, requesterId);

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
