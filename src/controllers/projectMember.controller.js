import {
    addProjectMemberService,
    getProjectMembersService,
    getProjectMemberByIdService,
    updateProjectMemberService,
    removeProjectMemberService
} from '../services/projectMember.service.js';

// 1. Add project member
export const addMember = async (req, res, next) => {
    try {
        const member = await addProjectMemberService(
            req.params.projectId,
            req.user.id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Project member added successfully',
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// 2. Get all project members
export const getMembers = async (req, res, next) => {
    try {
        const members = await getProjectMembersService(
            req.params.projectId,
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            success: true,
            data: members
        });
    } catch (error) {
        next(error);
    }
};

// 3. Get one project member
export const getMemberById = async (req, res, next) => {
    try {
        const member = await getProjectMemberByIdService(
            req.params.projectId,
            req.params.memberId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// 4. Update project member role
export const updateMember = async (req, res, next) => {
    try {
        const member = await updateProjectMemberService(
            req.params.projectId,
            req.params.memberId,
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Project member role updated successfully',
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// 5. Remove project member
export const removeMember = async (req, res, next) => {
    try {
        await removeProjectMemberService(
            req.params.projectId,
            req.params.memberId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: 'Project member removed successfully'
        });
    } catch (error) {
        next(error);
    }
};
