import { asc, eq } from 'drizzle-orm';

import { db } from '../db/index.js';
import { comments, users } from '../db/schema.js';

const commentSelection = {
    id: comments.id,
    issueId: comments.issueId,
    userId: comments.userId,
    content: comments.content,
    createdAt: comments.createdAt,
    updatedAt: comments.updatedAt,
    authorName: users.name,
    authorEmail: users.email
};

export const findCommentById = async (commentId) => {
    const result = await db
        .select(commentSelection)
        .from(comments)
        .innerJoin(users, eq(comments.userId, users.id))
        .where(eq(comments.id, commentId))
        .limit(1);

    return result[0] || null;
};

export const findCommentsByIssueId = async (issueId, { limit = 50, offset = 0 } = {}) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    return await db
        .select(commentSelection)
        .from(comments)
        .innerJoin(users, eq(comments.userId, users.id))
        .where(eq(comments.issueId, issueId))
        .orderBy(asc(comments.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);
};

export const addComment = async (commentData) => {
    const result = await db
        .insert(comments)
        .values(commentData)
        .returning({
            id: comments.id,
            issueId: comments.issueId,
            userId: comments.userId,
            content: comments.content,
            createdAt: comments.createdAt,
            updatedAt: comments.updatedAt
        });

    return result[0];
};

export const updateComment = async (commentId, content) => {
    const result = await db
        .update(comments)
        .set({
            content,
            updatedAt: new Date()
        })
        .where(eq(comments.id, commentId))
        .returning({
            id: comments.id,
            issueId: comments.issueId,
            userId: comments.userId,
            content: comments.content,
            createdAt: comments.createdAt,
            updatedAt: comments.updatedAt
        });

    return result[0] || null;
};

export const deleteComment = async (commentId) => {
    const result = await db
        .delete(comments)
        .where(eq(comments.id, commentId))
        .returning({
            id: comments.id
        });

    return result[0] || null;
};
