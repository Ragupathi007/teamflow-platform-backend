import {
    findWorkspaceBySlug,
    createWorkspace,
    findWorkspacesByUserId,
    findWorkspaceById,
    updateWorkspace,
    deleteWorkspace
} from '../repositories/workspace.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireWorkspaceMember } from '../utils/authorization.js';

// Generate URL-friendly workspace slug
const generateSlug = (name) => {
    return (
        name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'workspace'
    );
};

// 1. Create workspace
export const createWorkspaceService = async (userId, workspaceData) => {
    const slug = generateSlug(workspaceData.name);

    const existingWorkspace = await findWorkspaceBySlug(slug);

    if (existingWorkspace) {
        throw new AppError(
            'Workspace slug already exists. Choose another name.',
            409
        );
    }

    return await createWorkspace(
        {
            name: workspaceData.name,
            slug,
            description: workspaceData.description
        },
        userId
    );
};

// 2. Get all workspaces belonging to the logged-in user
export const getMyWorkspacesService = async (userId) => {
    return await findWorkspacesByUserId(userId);
};

// 3. Get workspace details
export const getWorkspaceByIdService = async (workspaceId, userId) => {
    const workspace = await findWorkspaceById(workspaceId);

    if (!workspace) {
        throw new AppError('Workspace not found', 404);
    }

    await requireWorkspaceMember(workspaceId, userId, {
        workspace,
        forbiddenMessage: 'You do not have access to this workspace'
    });

    return workspace;
};

// 4. Update workspace
export const updateWorkspaceService = async (
    workspaceId,
    userId,
    updateData
) => {
    const workspace = await findWorkspaceById(workspaceId);

    if (!workspace) {
        throw new AppError('Workspace not found', 404);
    }

    const { membership } = await requireWorkspaceMember(workspaceId, userId, {
        workspace,
        forbiddenMessage: 'You do not have access to this workspace'
    });

    if (!['owner', 'admin'].includes(membership.role)) {
        throw new AppError(
            'Only workspace owners and admins can update the workspace',
            403
        );
    }

    return await updateWorkspace(workspaceId, updateData);
};

// 5. Delete workspace
export const deleteWorkspaceService = async (workspaceId, userId) => {
    const workspace = await findWorkspaceById(workspaceId);

    if (!workspace) {
        throw new AppError('Workspace not found', 404);
    }

    const { membership } = await requireWorkspaceMember(workspaceId, userId, {
        workspace,
        forbiddenMessage: 'You do not have access to this workspace'
    });

    if (membership.role !== 'owner') {
        throw new AppError(
            'Only the workspace owner can delete the workspace',
            403
        );
    }

    return await deleteWorkspace(workspaceId);
};
