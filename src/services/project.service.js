import {
    createProject,
    findProjectsByWorkspaceId,
    updateProject,
    deleteProject
} from '../repositories/project.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireProjectAccess, requireWorkspaceRole } from '../utils/authorization.js';

// 1. Create project
export const createProjectService = async (
    workspaceId,
    userId,
    projectData
) => {
    await requireWorkspaceRole(workspaceId, userId, ['owner', 'admin'], {
        forbiddenMessage: 'You do not have access to this workspace',
        roleForbiddenMessage: 'Only workspace owners and admins can create projects'
    });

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
            throw new AppError(
                'A project with this key already exists in this workspace',
                409
            );
        }

        throw error;
    }
};

// 2. Get all projects in a workspace
export const getWorkspaceProjectsService = async (workspaceId, userId, query = {}) => {
    await requireWorkspaceRole(workspaceId, userId, ['owner', 'admin', 'member'], {
        forbiddenMessage: 'You do not have access to this workspace',
        roleForbiddenMessage: 'You do not have access to this workspace'
    });

    return await findProjectsByWorkspaceId(workspaceId, query);
};

// 3. Get project by ID
export const getProjectByIdService = async (projectId, userId) => {
    const { project } = await requireProjectAccess(projectId, userId, {
        forbiddenMessage: 'You do not have access to this workspace'
    });

    return project;
};

// 4. Update project
export const updateProjectService = async (projectId, userId, updateData) => {
    const { workspaceMembership } = await requireProjectAccess(projectId, userId, {
        forbiddenMessage: 'You do not have access to this workspace'
    });

    if (!['owner', 'admin'].includes(workspaceMembership.role)) {
        throw new AppError(
            'Only workspace owners and admins can update projects',
            403
        );
    }

    try {
        return await updateProject(projectId, updateData);
    } catch (error) {
        if (error.code === '23505') {
            throw new AppError(
                'A project with this key already exists in this workspace',
                409
            );
        }

        throw error;
    }
};

// 5. Delete project
export const deleteProjectService = async (projectId, userId) => {
    const { workspaceMembership } = await requireProjectAccess(projectId, userId, {
        forbiddenMessage: 'You do not have access to this workspace'
    });

    if (workspaceMembership.role !== 'owner') {
        throw new AppError(
            'Only the workspace owner can delete projects',
            403
        );
    }

    return await deleteProject(projectId);
};
