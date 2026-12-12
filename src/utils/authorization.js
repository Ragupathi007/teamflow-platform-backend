import { AppError } from './AppError.js';
import {
    findWorkspaceById,
    findWorkspaceMembership
} from '../repositories/workspace.repository.js';
import { findProjectById } from '../repositories/project.repository.js';
import { findProjectMembershipByUser } from '../repositories/projectMember.repository.js';

export const requireWorkspaceMember = async (
    workspaceId,
    userId,
    {
        workspace = null,
        membership = null,
        workspaceNotFoundMessage = 'Workspace not found',
        forbiddenMessage = 'You do not have access to this workspace'
    } = {}
) => {
    const resolvedWorkspace = workspace ?? await findWorkspaceById(workspaceId);

    if (!resolvedWorkspace) {
        throw new AppError(workspaceNotFoundMessage, 404);
    }

    const resolvedMembership = membership ?? await findWorkspaceMembership(workspaceId, userId);

    if (!resolvedMembership) {
        throw new AppError(forbiddenMessage, 403);
    }

    return { workspace: resolvedWorkspace, membership: resolvedMembership };
};

export const requireWorkspaceRole = async (
    workspaceId,
    userId,
    allowedRoles,
    {
        workspace = null,
        membership = null,
        workspaceNotFoundMessage = 'Workspace not found',
        forbiddenMessage = 'You do not have access to this workspace',
        roleForbiddenMessage = forbiddenMessage
    } = {}
) => {
    const context = await requireWorkspaceMember(workspaceId, userId, {
        workspace,
        membership,
        workspaceNotFoundMessage,
        forbiddenMessage
    });

    if (!allowedRoles.includes(context.membership.role)) {
        throw new AppError(roleForbiddenMessage, 403);
    }

    return context;
};

export const requireProjectAccess = async (
    projectId,
    userId,
    {
        project = null,
        workspace = null,
        workspaceMembership = null,
        projectNotFoundMessage = 'Project not found',
        workspaceNotFoundMessage = 'Workspace not found',
        forbiddenMessage = 'You do not have access to this workspace'
    } = {}
) => {
    const resolvedProject = project ?? await findProjectById(projectId);

    if (!resolvedProject) {
        throw new AppError(projectNotFoundMessage, 404);
    }

    const workspaceContext = await requireWorkspaceMember(
        resolvedProject.workspaceId,
        userId,
        {
            workspace,
            membership: workspaceMembership,
            workspaceNotFoundMessage,
            forbiddenMessage
        }
    );

    return {
        project: resolvedProject,
        workspace: workspaceContext.workspace,
        workspaceMembership: workspaceContext.membership
    };
};

export const requireProjectRole = async (
    projectId,
    userId,
    {
        allowedWorkspaceRoles = [],
        allowedProjectRoles = [],
        project = null,
        workspace = null,
        workspaceMembership = null,
        projectMembership = null,
        projectNotFoundMessage = 'Project not found',
        workspaceNotFoundMessage = 'Workspace not found',
        forbiddenMessage = 'You do not have access to this workspace',
        roleForbiddenMessage = forbiddenMessage
    } = {}
) => {
    const access = await requireProjectAccess(projectId, userId, {
        project,
        workspace,
        workspaceMembership,
        projectNotFoundMessage,
        workspaceNotFoundMessage,
        forbiddenMessage
    });

    const resolvedProjectMembership = projectMembership
        ?? await findProjectMembershipByUser(access.project.id, userId);

    const hasWorkspaceRole = allowedWorkspaceRoles.includes(access.workspaceMembership.role);
    const hasProjectRole = allowedProjectRoles.includes(resolvedProjectMembership?.role);

    if (!hasWorkspaceRole && !hasProjectRole) {
        throw new AppError(roleForbiddenMessage, 403);
    }

    return {
        ...access,
        projectMembership: resolvedProjectMembership
    };
};
