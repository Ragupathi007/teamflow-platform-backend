import {
    findWorkspaceBySlug,
    createWorkspace,
    findWorkspacesByUserId,
    findWorkspaceById,
    updateWorkspace,
    deleteWorkspace
} from '../repositories/workspace.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireWorkspaceMember, requireWorkspaceRole } from '../utils/authorization.js';
import { recordActivity } from './event.service.js';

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

    const workspace = await createWorkspace(
        {
            name: workspaceData.name,
            slug,
            description: workspaceData.description
        },
        userId
    );

    await recordActivity({
        actorId: userId,
        workspaceId: workspace.id,
        entityType: 'workspace',
        entityId: workspace.id,
        action: 'WORKSPACE_CREATED',
        metadata: { name: workspace.name, slug: workspace.slug }
    });

    return workspace;
};

// 2. Get all workspaces belonging to the logged-in user
export const getMyWorkspacesService = async (userId, query = {}) => {
    return await findWorkspacesByUserId(userId, query);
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

    await requireWorkspaceRole(workspaceId, userId, ['owner', 'admin'], {
        workspace,
        forbiddenMessage: 'You do not have access to this workspace',
        roleForbiddenMessage: 'Only workspace owners and admins can update the workspace'
    });

    const updated = await updateWorkspace(workspaceId, updateData);

    if (updated) {
        await recordActivity({
            actorId: userId,
            workspaceId: updated.id,
            entityType: 'workspace',
            entityId: updated.id,
            action: 'WORKSPACE_UPDATED',
            metadata: { name: updated.name }
        });
    }

    return updated;
};

// 5. Delete workspace
export const deleteWorkspaceService = async (workspaceId, userId) => {
    const workspace = await findWorkspaceById(workspaceId);

    if (!workspace) {
        throw new AppError('Workspace not found', 404);
    }

    await requireWorkspaceRole(workspaceId, userId, ['owner'], {
        workspace,
        forbiddenMessage: 'You do not have access to this workspace',
        roleForbiddenMessage: 'Only the workspace owner can delete the workspace'
    });

    return await deleteWorkspace(workspaceId);
};
