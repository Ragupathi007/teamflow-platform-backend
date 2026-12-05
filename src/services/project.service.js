import {
    findWorkspaceById,
    findWorkspaceMembership
} from '../repositories/workspace.repository.js';

import {
    createProject,
    findProjectsByWorkspaceId,
    findProjectById,
    updateProject,
    deleteProject
} from '../repositories/project.repository.js';

// Helper to create errors with HTTP status codes
const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// Ensure workspace exists and requester is a member
const requireWorkspaceMembership = async (workspaceId, userId) => {
    const workspace = await findWorkspaceById(workspaceId);

    if (!workspace) {
        throw createError('Workspace not found', 404);
    }

    const membership = await findWorkspaceMembership(workspaceId, userId);

    if (!membership) {
        throw createError('You do not have access to this workspace', 403);
    }

    return { workspace, membership };
};

// Load project, then authorize against its workspace
const requireProjectAccess = async (projectId, userId) => {
    const project = await findProjectById(projectId);

    if (!project) {
        throw createError('Project not found', 404);
    }

    const { membership } = await requireWorkspaceMembership(
        project.workspaceId,
        userId
    );

    return { project, membership };
};

// 1. Create project
export const createProjectService = async (
    workspaceId,
    userId,
    projectData
) => {
    const { membership } = await requireWorkspaceMembership(workspaceId, userId);

    if (!['owner', 'admin'].includes(membership.role)) {
        throw createError(
            'Only workspace owners and admins can create projects',
            403
        );
    }

    try {
        return await createProject(
            {
                workspaceId,
                name: projectData.name,
                key: projectData.key,
                description: projectData.description
            },
            userId
        );
    } catch (error) {
        if (error.code === '23505') {
            throw createError(
                'A project with this key already exists in this workspace',
                409
            );
        }

        throw error;
    }
};

// 2. Get all projects in a workspace
export const getWorkspaceProjectsService = async (workspaceId, userId) => {
    await requireWorkspaceMembership(workspaceId, userId);

    return await findProjectsByWorkspaceId(workspaceId);
};

// 3. Get project by ID
export const getProjectByIdService = async (projectId, userId) => {
    const { project } = await requireProjectAccess(projectId, userId);

    return project;
};

// 4. Update project
export const updateProjectService = async (projectId, userId, updateData) => {
    const { membership } = await requireProjectAccess(projectId, userId);

    if (!['owner', 'admin'].includes(membership.role)) {
        throw createError(
            'Only workspace owners and admins can update projects',
            403
        );
    }

    try {
        return await updateProject(projectId, updateData);
    } catch (error) {
        if (error.code === '23505') {
            throw createError(
                'A project with this key already exists in this workspace',
                409
            );
        }

        throw error;
    }
};

// 5. Delete project
export const deleteProjectService = async (projectId, userId) => {
    const { membership } = await requireProjectAccess(projectId, userId);

    if (membership.role !== 'owner') {
        throw createError(
            'Only the workspace owner can delete projects',
            403
        );
    }

    return await deleteProject(projectId);
};
