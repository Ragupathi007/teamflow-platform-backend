import { findProjectById } from '../repositories/project.repository.js';
import { findProjectMembershipByUser } from '../repositories/projectMember.repository.js';
import {
    findWorkspaceById,
    findWorkspaceMembership
} from '../repositories/workspace.repository.js';
import {
    createIssue,
    deleteIssue,
    findIssueById,
    findIssuesByProjectId,
    updateIssue
} from '../repositories/issue.repository.js';

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const canManageIssue = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership.role)) {
        return true;
    }

    return ['lead', 'admin', 'member'].includes(projectMembership?.role);
};

const canDeleteIssue = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership.role)) {
        return true;
    }

    return ['lead', 'admin'].includes(projectMembership?.role);
};

const getProjectAccessContext = async (projectId, requesterId) => {
    const project = await findProjectById(projectId);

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

    const projectMembership = await findProjectMembershipByUser(projectId, requesterId);

    return { project, workspaceMembership, projectMembership };
};

const getIssueAccessContext = async (issueId, requesterId) => {
    const issue = await findIssueById(issueId);

    if (!issue) {
        throw createError('Issue not found', 404);
    }

    const access = await getProjectAccessContext(issue.projectId, requesterId);

    return { issue, ...access };
};

const ensureAssigneeIsProjectMember = async (projectId, assigneeId) => {
    const assigneeMembership = await findProjectMembershipByUser(projectId, assigneeId);

    if (!assigneeMembership) {
        throw createError('Assignee must be a member of this project', 400);
    }
};

export const createIssueService = async (projectId, requesterId, issueData) => {
    const { workspaceMembership, projectMembership } = await getProjectAccessContext(projectId, requesterId);

    if (!canManageIssue(workspaceMembership, projectMembership)) {
        throw createError('You do not have permission to create issues in this project', 403);
    }

    if (issueData.assigneeId) {
        await ensureAssigneeIsProjectMember(projectId, issueData.assigneeId);
    }

    try {
        return await createIssue({
            projectId,
            title: issueData.title,
            description: issueData.description,
            type: issueData.type,
            status: issueData.status,
            priority: issueData.priority,
            assigneeId: issueData.assigneeId ?? null,
            reporterId: requesterId
        });
    } catch (error) {
        if (error.code === '23505') {
            throw createError('Issue number conflict. Please retry.', 409);
        }

        throw error;
    }
};

export const getProjectIssuesService = async (projectId, requesterId, filters) => {
    await getProjectAccessContext(projectId, requesterId);

    return await findIssuesByProjectId(projectId, filters);
};

export const getIssueByIdService = async (issueId, requesterId) => {
    const { issue } = await getIssueAccessContext(issueId, requesterId);

    return issue;
};

export const updateIssueService = async (issueId, requesterId, updateData) => {
    const { issue, workspaceMembership, projectMembership } = await getIssueAccessContext(issueId, requesterId);

    if (!canManageIssue(workspaceMembership, projectMembership)) {
        throw createError('You do not have permission to update this issue', 403);
    }

    if (Object.prototype.hasOwnProperty.call(updateData, 'assigneeId')) {
        if (updateData.assigneeId) {
            await ensureAssigneeIsProjectMember(issue.projectId, updateData.assigneeId);
        } else {
            updateData.assigneeId = null;
        }
    }

    const updated = await updateIssue(issueId, updateData);

    if (!updated) {
        throw createError('Issue not found', 404);
    }

    return updated;
};

export const deleteIssueService = async (issueId, requesterId) => {
    const { workspaceMembership, projectMembership } = await getIssueAccessContext(issueId, requesterId);

    if (!canDeleteIssue(workspaceMembership, projectMembership)) {
        throw createError('You do not have permission to delete this issue', 403);
    }

    const deleted = await deleteIssue(issueId);

    if (!deleted) {
        throw createError('Issue not found', 404);
    }

    return deleted;
};
