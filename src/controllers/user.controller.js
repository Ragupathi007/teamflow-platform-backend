import {
    updateUserProfile, getUserProfile, listUsers
} from '../services/user.service.js';

// List users for member pickers
export const getUsers = async (req, res, next) => {
    try {
        const users = await listUsers({
            excludeUserId: req.user.id,
            search: (req.validatedQuery ?? req.query).search,
            limit: (req.validatedQuery ?? req.query).limit
        });

        return res.status(200).json({
            success: true,
            data: users
        });
    } catch (error) {
        next(error);
    }
};

// Update current user's profile
export const updateMe = async (req, res, next) => {
    try {
        const updatedUser = await updateUserProfile(
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: updatedUser
        });
    } catch (error) {
        next(error);
    }
};


// Get another user's public profile
export const getUserById = async (req, res, next) => {
    try {
        const user = await getUserProfile(req.params.id);

        return res.status(200).json({
            success: true,
            message: 'User profile retrieved successfully',
            data: user
        });
    } catch (error) {
        next(error);
    }
};
