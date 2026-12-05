import { findIssueById } from '../repositories/issue.repository.js';
import { findProjectById } from '../repositories/project.repository.js';
import { findProjectMembershipByUser } from '../repositories/projectMember.repository.js';
import { findWorkspaceById, findWorkspaceMembership } from '../repositories/workspace.repository.js';
import { addComment, deleteComment, findCommentById, findCommentsByIssueId, updateComment } from '../repositories/comment.repository.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const canManageIssueLike = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership?.role)) {
        return true;
    }

    return ['lead', 'admin', 'member'].includes(projectMembership?.role);
};

const canManageComment = (workspaceMembership, projectMembership, userId, commentUserId) => {
    if (userId === commentUserId) {
        return true;
    }

    if (['owner', 'admin'].includes(workspaceMembership?.role)) {
        return true;
    }

    return ['lead', 'admin'].includes(projectMembership?.role);
};

const getCommentAccessContext = async (commentId, requesterId) => {
    const comment = await findCommentById(commentId);

    if (!comment) {
        throw createError('Comment not found', 404);
    }

    const issue = await findIssueById(comment.issueId);

    if (!issue) {
        throw createError('Issue not found', 404);
    }

    const project = await findProjectById(issue.projectId);

    if (!project) {
        throw createError('Project not found', 404);
    }

    const workspace = await findWorkspaceById(project.workspaceId);

    if (!workspace) {
        throw createError('Workspace not found', 404);
    }

    const workspaceMembership = await findWorkspaceMembership(project.workspaceId, requesterId);

    if (!workspaceMembership) {
        throw createError('You do not have access to this workspace', 403);
    }

    const projectMembership = await findProjectMembershipByUser(project.id, requesterId);

    return { comment, issue, project, workspace, workspaceMembership, projectMembership };
};

// Create a comment on an issue
export const createCommentService = async (issueId, requesterId, content) => {
    const issue = await findIssueById(issueId);

    if (!issue) {
        throw createError('Issue not found', 404);
    }

    const project = await findProjectById(issue.projectId);

    if (!project) {
        throw createError('Project not found', 404);
    }

    const workspace = await findWorkspaceById(project.workspaceId);

    if (!workspace) {
        throw createError('Workspace not found', 404);
    }

    const workspaceMembership = await findWorkspaceMembership(project.workspaceId, requesterId);

    if (!workspaceMembership) {
        throw createError('You do not have access to this workspace', 403);
    }

    const projectMembership = await findProjectMembershipByUser(project.id, requesterId);

    if (!canManageIssueLike(workspaceMembership, projectMembership)) {
        throw createError('You do not have permission to comment on this issue', 403);
    }

    const created = await addComment({
        issueId,
        userId: requesterId,
        content
    });

    if (!created) {
        throw createError('Comment not found', 404);
    }

    const comment = await findCommentById(created.id);

    if (!comment) {
        throw createError('Comment not found', 404);
    }

    return comment;
};

// List comments for an issue
export const getCommentsService = async (issueId, requesterId) => {
    const issue = await findIssueById(issueId);

    if (!issue) {
        throw createError('Issue not found', 404);
    }

    const project = await findProjectById(issue.projectId);

    if (!project) {
        throw createError('Project not found', 404);
    }

    const workspace = await findWorkspaceById(project.workspaceId);

    if (!workspace) {
        throw createError('Workspace not found', 404);
    }

    const workspaceMembership = await findWorkspaceMembership(project.workspaceId, requesterId);

    if (!workspaceMembership) {
        throw createError('You do not have access to this workspace', 403);
    }

    return await findCommentsByIssueId(issueId);
};

// Update a comment
export const updateCommentService = async (commentId, requesterId, content) => {
    const { comment, workspaceMembership, projectMembership } = await getCommentAccessContext(commentId, requesterId);

    if (!canManageComment(workspaceMembership, projectMembership, requesterId, comment.userId)) {
        throw createError('You do not have permission to update this comment', 403);
    }

    const updated = await updateComment(commentId, content);

    if (!updated) {
        throw createError('Comment not found', 404);
    }

    const commentAfterUpdate = await findCommentById(commentId);

    if (!commentAfterUpdate) {
        throw createError('Comment not found', 404);
    }

    return commentAfterUpdate;
};

// Delete a comment
export const deleteCommentService = async (commentId, requesterId) => {
    const { workspaceMembership, projectMembership } = await getCommentAccessContext(commentId, requesterId);
    const comment = await findCommentById(commentId);

    if (!comment) {
        throw createError('Comment not found', 404);
    }

    if (!canManageComment(workspaceMembership, projectMembership, requesterId, comment.userId)) {
        throw createError('You do not have permission to delete this comment', 403);
    }

    const deleted = await deleteComment(commentId);

    if (!deleted) {
        throw createError('Comment not found', 404);
    }

    return deleted;
};
