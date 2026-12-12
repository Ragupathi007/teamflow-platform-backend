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

// 1. Add workspace member
export const addWorkspaceMemberService = async (
    workspaceId,
    requesterId,
    memberData
) => {
    const { membership } = await requireWorkspaceRole(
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

    return await addWorkspaceMember({
        workspaceId,
        userId: user.id,
        role: memberData.role
    });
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
    await requireWorkspaceRole(workspaceId, requesterId, ['owner'], {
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

    return await updateWorkspaceMember(
        workspaceId,
        memberId,
        memberData.role
    );
};

// 5. Remove workspace member
export const removeWorkspaceMemberService = async (
    workspaceId,
    memberId,
    requesterId
) => {
    const { membership } = await requireWorkspaceRole(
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

    return await removeWorkspaceMember(workspaceId, memberId);
};
