import { and, asc, eq, ilike, ne, or } from 'drizzle-orm';

import { db } from '../db/index.js';
import { users } from '../db/schema.js';

// Find user by ID
export const findUserById = async (userId) => {
    const result = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email,
            createdAt: users.createdAt
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

    return result[0] || null;
};

// List users for member pickers (exclude current user; optional search)
export const findUsers = async ({ excludeUserId, search, limit = 20 } = {}) => {
    const conditions = [];

    if (excludeUserId) {
        conditions.push(ne(users.id, excludeUserId));
    }

    if (search) {
        const pattern = `%${search}%`;
        conditions.push(or(ilike(users.name, pattern), ilike(users.email, pattern)));
    }

    let query = db
        .select({
            id: users.id,
            name: users.name,
            email: users.email
        })
        .from(users);

    if (conditions.length > 0) {
        query = query.where(and(...conditions));
    }

    return await query.orderBy(asc(users.name)).limit(limit);
};

// Update user profile
export const updateUser = async (userId, userData) => {
    const result = await db
        .update(users)
        .set({
            ...userData,
            updatedAt: new Date()
        })
        .where(eq(users.id, userId))
        .returning({
            id: users.id,
            name: users.name,
            email: users.email,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt
        });

    return result[0] || null;
};
