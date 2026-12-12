import { findWorkspaceMembership } from '../repositories/workspace.repository.js';
import { findUserById } from '../repositories/user.repository.js';
import {
    addProjectMember,
    addProjectLeadMemberTransactional,
    findProjectLead,
    findProjectMemberById,
    findProjectMembers,
    findProjectMembershipByUser,
    findUserByEmail,
    removeProjectMember,
    transferProjectLead,
    updateProjectMemberRole
} from '../repositories/projectMember.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireProjectAccess } from '../utils/authorization.js';

const ROLE_RANK = {
    viewer: 1,
    member: 2,
    admin: 3,
    lead: 4
};

const getProjectAccessContext = async (projectId, requesterId) => {
    const { project, workspace, workspaceMembership } = await requireProjectAccess(projectId, requesterId, {
        forbiddenMessage: 'You do not have access to this workspace'
    });

    const requesterProjectMembership = await findProjectMembershipByUser(
        projectId,
        requesterId
    );

    return {
        project,
        workspace,
        workspaceMembership,
        requesterProjectMembership
    };
};

const canManageProjectMembers = (workspaceMembership, requesterProjectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership.role)) {
        return true;
    }

    return ['lead', 'admin'].includes(requesterProjectMembership?.role);
};

const ensureCanManageRegularRoles = ({
    workspaceMembership,
    requesterProjectMembership,
    targetMember,
    nextRole,
    requesterId
}) => {
    const isWorkspaceOwner = workspaceMembership.role === 'owner';
    const isWorkspaceAdmin = workspaceMembership.role === 'admin';
    const isProjectLead = requesterProjectMembership?.role === 'lead';
    const isProjectAdmin = requesterProjectMembership?.role === 'admin';

    if (!isWorkspaceOwner && !isWorkspaceAdmin && !isProjectLead && !isProjectAdmin) {
        throw new AppError('You do not have permission to manage project members', 403);
    }

    if (targetMember.role === 'lead') {
        throw new AppError('Only the workspace owner can change the project lead', 403);
    }

    if (nextRole === 'lead' || nextRole === 'admin') {
        throw new AppError('Only the workspace owner can assign this role', 403);
    }

    if (targetMember.role === 'admin' && !isWorkspaceOwner) {
        throw new AppError('Only the workspace owner can manage a project admin', 403);
    }

    if ((isProjectLead || isProjectAdmin) && targetMember.userId === requesterId) {
        const currentRank = ROLE_RANK[targetMember.role] || 0;
        const nextRank = ROLE_RANK[nextRole] || 0;

        if (nextRank > currentRank) {
            throw new AppError('Project leads and admins cannot promote themselves to higher roles', 403);
        }
    }
};

// 1. Add project member
export const addProjectMemberService = async (projectId, requesterId, memberData) => {
    const { project, workspaceMembership, requesterProjectMembership } =
        await getProjectAccessContext(projectId, requesterId);

    if (!canManageProjectMembers(workspaceMembership, requesterProjectMembership)) {
        throw new AppError('You do not have permission to add project members', 403);
    }

    const role = memberData.role || 'member';
    const isWorkspaceOwner = workspaceMembership.role === 'owner';

    if ((role === 'lead' || role === 'admin') && !isWorkspaceOwner) {
        throw new AppError('Only the workspace owner can assign the lead or admin role', 403);
    }

    if (!['lead', 'admin', 'member', 'viewer'].includes(role)) {
        throw new AppError('Invalid project role', 400);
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

    const targetWorkspaceMembership = await findWorkspaceMembership(
        project.workspaceId,
        user.id
    );

    if (!targetWorkspaceMembership) {
        throw new AppError('User must be a member of the workspace before being added to the project', 400);
    }

    const existingProjectMembership = await findProjectMembershipByUser(projectId, user.id);

    if (existingProjectMembership) {
        throw new AppError('User is already a project member', 409);
    }

    if (role === 'lead') {
        const currentLead = await findProjectLead(projectId);

        try {
            return await addProjectLeadMemberTransactional(projectId, user.id, currentLead?.id);
        } catch (error) {
            if (error.code === '23505') {
                throw new AppError('User is already a project member', 409);
            }
            throw error;
        }
    }

    try {
        return await addProjectMember({
            projectId,
            userId: user.id,
            role
        });
    } catch (error) {
        if (error.code === '23505') {
            throw new AppError('User is already a project member', 409);
        }
        throw error;
    }
};


// 2. Get all project members
export const getProjectMembersService = async (projectId, requesterId, query = {}) => {
    await getProjectAccessContext(projectId, requesterId);
    return await findProjectMembers(projectId, query);
};

// 3. Get one project member
export const getProjectMemberByIdService = async (projectId, memberId, requesterId) => {
    await getProjectAccessContext(projectId, requesterId);

    const member = await findProjectMemberById(projectId, memberId);

    if (!member) {
        throw new AppError('Project member not found', 404);
    }

    return member;
};

// 4. Update project member role
export const updateProjectMemberService = async (
    projectId,
    memberId,
    requesterId,
    memberData
) => {
    const { workspaceMembership, requesterProjectMembership } =
        await getProjectAccessContext(projectId, requesterId);

    const targetMember = await findProjectMemberById(projectId, memberId);

    if (!targetMember) {
        throw new AppError('Project member not found', 404);
    }

    const nextRole = memberData.role;
    const isWorkspaceOwner = workspaceMembership.role === 'owner';

    if (nextRole === 'lead') {
        if (!isWorkspaceOwner) {
            throw new AppError('Only the workspace owner can assign or transfer the lead role', 403);
        }

        if (targetMember.role === 'lead') {
            return targetMember;
        }

        const currentLead = await findProjectLead(projectId);
        const updated = await transferProjectLead(projectId, targetMember.id, currentLead?.id);
        return updated;
    }

    if (nextRole === 'admin') {
        if (!isWorkspaceOwner) {
            throw new AppError('Only the workspace owner can assign the admin role', 403);
        }

        if (targetMember.role === 'lead') {
            throw new AppError('Project lead role can only be transferred by the workspace owner', 403);
        }

        if ((requesterProjectMembership?.role === 'lead' || requesterProjectMembership?.role === 'admin') && targetMember.userId === requesterId) {
            throw new AppError('Project leads and admins cannot promote themselves to higher roles', 403);
        }

        return await updateProjectMemberRole(projectId, memberId, nextRole);
    }

    // member/viewer
    if (isWorkspaceOwner) {
        if (targetMember.role === 'lead') {
            throw new AppError('The project lead cannot be demoted. Transfer the lead role first', 403);
        }
        return await updateProjectMemberRole(projectId, memberId, nextRole);
    }

    ensureCanManageRegularRoles({
        workspaceMembership,
        requesterProjectMembership,
        targetMember,
        nextRole,
        requesterId
    });

    return await updateProjectMemberRole(projectId, memberId, nextRole);
};

// 5. Remove project member
export const removeProjectMemberService = async (projectId, memberId, requesterId) => {
    const { workspaceMembership, requesterProjectMembership } =
        await getProjectAccessContext(projectId, requesterId);

    const targetMember = await findProjectMemberById(projectId, memberId);

    if (!targetMember) {
        throw new AppError('Project member not found', 404);
    }

    if (targetMember.role === 'lead') {
        throw new AppError('The project lead cannot be removed. Transfer the lead role first', 403);
    }

    const isWorkspaceOwner = workspaceMembership.role === 'owner';

    if (isWorkspaceOwner) {
        return await removeProjectMember(projectId, memberId);
    }

    if (!canManageProjectMembers(workspaceMembership, requesterProjectMembership)) {
        throw new AppError('You do not have permission to remove project members', 403);
    }

    if (targetMember.role === 'admin') {
        throw new AppError('Only the workspace owner can remove a project admin', 403);
    }

    if (requesterProjectMembership?.role === 'admin' && targetMember.role !== 'member' && targetMember.role !== 'viewer') {
        throw new AppError('Project admins can remove only regular members and viewers', 403);
    }

    return await removeProjectMember(projectId, memberId);
};
