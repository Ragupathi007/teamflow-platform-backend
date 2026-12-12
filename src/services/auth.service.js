import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import {
    findUserByEmail,
    createUser,
    findUserById
} from '../repositories/auth.repository.js';

export const registerUser = async (userData) => {
    const existingUser = await findUserByEmail(userData.email);

    if (existingUser) {
        throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(userData.password, 12);

    const createdUser = await createUser({
        name: userData.name,
        email: userData.email,
        passwordHash
    });

    return createdUser;
};

export const loginUser = async (loginData) => {
    const user = await findUserByEmail(loginData.email);

    if (!user) {
        throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(
        loginData.password,
        user.passwordHash
    );

    if (!isPasswordValid) {
        throw new AppError('Invalid email or password', 401);
    }

    const token = jwt.sign(
        { userId: user.id },
        env.JWT_SECRET,
        { expiresIn: env.JWT_EXPIRES_IN }
    );

    return {
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        }
    };
};

export const getCurrentUser = async (userId) => {
    const user = await findUserById(userId);

    if (!user) {
        throw new AppError('User not found', 404);
    }

    return user;
};
