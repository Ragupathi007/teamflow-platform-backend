import {
    findWorkspaceMembership,
    findUserByEmail,
    addWorkspaceMember,
    findWorkspaceMembers,
    findWorkspaceMemberById,
    updateWorkspaceMember,
    removeWorkspaceMember
} from '../repositories/workspaceMember.repository.js';
import { findUserById } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireWorkspaceMember, requireWorkspaceRole } from '../utils/authorization.js';
import { dispatchNotifications, recordActivity } from './event.service.js';

// 1. Add workspace member
export const addWorkspaceMemberService = async (
    workspaceId,
    requesterId,
    memberData
) => {
    const { workspace, membership } = await requireWorkspaceRole(
        workspaceId,
        requesterId,
        ['owner', 'admin'],
        {
            forbiddenMessage: 'You are not a member of this workspace',
            roleForbiddenMessage: 'You do not have permission to add members'
        }
    );

    // Only owners can assign the admin role
    if (memberData.role === 'admin' && membership.role !== 'owner') {
        throw new AppError('Only the workspace owner can assign the admin role', 403);
    }

    let user = null;

    if (memberData.userId) {
        user = await findUserById(memberData.userId);
        if (!user) {
            throw new AppError('User not found', 404);
        }
    } else {
        user = await findUserByEmail(memberData.email);

        if (!user) {
            throw new AppError('No registered user found with this email', 404);
        }
    }

    const existingMembership = await findWorkspaceMembership(
        workspaceId,
        user.id
    );

    if (existingMembership) {
        throw new AppError('User is already a workspace member', 409);
    }

    const added = await addWorkspaceMember({
        workspaceId,
        userId: user.id,
        role: memberData.role
    });

    await Promise.all([
        dispatchNotifications(requesterId, [
            {
                userId: user.id,
                type: 'WORKSPACE_MEMBER_ADDED',
                title: `Added to ${workspace.name}`,
                message: `You were added to workspace "${workspace.name}" as ${added.role}.`,
                entityType: 'workspace',
                entityId: workspace.id
            }
        ]),
        recordActivity({
            actorId: requesterId,
            workspaceId: workspace.id,
            entityType: 'workspace_member',
            entityId: added.id,
            action: 'WORKSPACE_MEMBER_ADDED',
            metadata: { memberName: user.name, role: added.role, workspaceName: workspace.name }
        })
    ]);

    return added;
};

// 2. Get all workspace members
export const getWorkspaceMembersService = async (
    workspaceId,
    requesterId,
    query = {}
) => {
    await requireWorkspaceMember(workspaceId, requesterId, {
        forbiddenMessage: 'You are not a member of this workspace'
    });

    return await findWorkspaceMembers(workspaceId, query);
};

// 3. Get one workspace member
export const getWorkspaceMemberByIdService = async (
    workspaceId,
    memberId,
    requesterId
) => {
    await requireWorkspaceMember(workspaceId, requesterId, {
        forbiddenMessage: 'You are not a member of this workspace'
    });

    const member = await findWorkspaceMemberById(
        workspaceId,
        memberId
    );

    if (!member) {
        throw new AppError('Workspace member not found', 404);
    }

    return member;
};

// 4. Update workspace member role
export const updateWorkspaceMemberService = async (
    workspaceId,
    memberId,
    requesterId,
    memberData
) => {
    const { workspace } = await requireWorkspaceRole(workspaceId, requesterId, ['owner'], {
        forbiddenMessage: 'You are not a member of this workspace',
        roleForbiddenMessage: 'Only the workspace owner can update member roles'
    });

    const targetMember = await findWorkspaceMemberById(
        workspaceId,
        memberId
    );

    if (!targetMember) {
        throw new AppError('Workspace member not found', 404);
    }

    if (targetMember.role === 'owner') {
        throw new AppError('The workspace owner role cannot be changed here', 403);
    }

    const updated = await updateWorkspaceMember(
        workspaceId,
        memberId,
        memberData.role
    );

    if (updated && targetMember.role !== memberData.role) {
        await Promise.all([
            dispatchNotifications(requesterId, [
                {
                    userId: targetMember.userId,
                    type: 'WORKSPACE_ROLE_CHANGED',
                    title: `Workspace role updated`,
                    message: `Your role in "${workspace.name}" changed from ${targetMember.role} to ${memberData.role}.`,
                    entityType: 'workspace',
                    entityId: workspace.id
                }
            ]),
            recordActivity({
                actorId: requesterId,
                workspaceId: workspace.id,
                entityType: 'workspace_member',
                entityId: targetMember.id,
                action: 'WORKSPACE_ROLE_CHANGED',
                metadata: {
                    memberName: targetMember.name,
                    fromRole: targetMember.role,
                    toRole: memberData.role
                }
            })
        ]);
    }

    return updated;
};

// 5. Remove workspace member
export const removeWorkspaceMemberService = async (
    workspaceId,
    memberId,
    requesterId
) => {
    const { workspace, membership } = await requireWorkspaceRole(
        workspaceId,
        requesterId,
        ['owner', 'admin'],
        {
            forbiddenMessage: 'You are not a member of this workspace',
            roleForbiddenMessage: 'You do not have permission to remove members'
        }
    );

    const targetMember = await findWorkspaceMemberById(
        workspaceId,
        memberId
    );

    if (!targetMember) {
        throw new AppError('Workspace member not found', 404);
    }

    if (targetMember.role === 'owner') {
        throw new AppError('The workspace owner cannot be removed', 403);
    }

    // Admins can remove regular members, but not other admins
    if (membership.role === 'admin' && targetMember.role !== 'member') {
        throw new AppError('Admins can only remove regular members', 403);
    }

    const removed = await removeWorkspaceMember(workspaceId, memberId);

    if (removed) {
        await Promise.all([
            dispatchNotifications(requesterId, [
                {
                    userId: targetMember.userId,
                    type: 'WORKSPACE_MEMBER_REMOVED',
                    title: `Removed from ${workspace.name}`,
                    message: `You were removed from workspace "${workspace.name}".`,
                    entityType: 'workspace',
                    entityId: workspace.id
                }
            ]),
            recordActivity({
                actorId: requesterId,
                workspaceId: workspace.id,
                entityType: 'workspace_member',
                entityId: targetMember.id,
                action: 'WORKSPACE_MEMBER_REMOVED',
                metadata: { memberName: targetMember.name }
            })
        ]);
    }

    return removed;
};
