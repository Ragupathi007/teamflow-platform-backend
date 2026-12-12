import {
    findUserById,
    findUsers,
    updateUser
} from '../repositories/user.repository.js';
import { findUserByEmail } from '../repositories/auth.repository.js';
import { AppError } from '../utils/AppError.js';

// List users for pickers
export const listUsers = async ({ excludeUserId, search, limit }) => {
    return await findUsers({ excludeUserId, search, limit });
};

// Update user profile
export const updateUserProfile = async (userId, userData) => {
    const existingUser = await findUserById(userId);

    if (!existingUser) {
        throw new AppError('User not found', 404);
    }

    if (userData.email) {
        const emailUser = await findUserByEmail(userData.email);

        if (emailUser && emailUser.id !== userId) {
            throw new AppError('Email is already registered', 409);
        }
    }

    const updatedUser = await updateUser(userId, userData);

    return updatedUser;
};

// Get another user's public profile
export const getUserProfile = async (userId) => {
    const user = await findUserById(userId);

    if (!user) {
        throw new AppError('User not found', 404);
    }

    return user;
};
