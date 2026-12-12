import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { notifications } from '../db/schema.js';

const baseSelection = {
    id: notifications.id,
    userId: notifications.userId,
    type: notifications.type,
    title: notifications.title,
    message: notifications.message,
    entityType: notifications.entityType,
    entityId: notifications.entityId,
    isRead: notifications.isRead,
    createdAt: notifications.createdAt,
    readAt: notifications.readAt
};

export const createNotification = async (data, executor = db) => {
    const [row] = await executor
        .insert(notifications)
        .values(data)
        .returning(baseSelection);
    return row || null;
};

export const createNotifications = async (rows, executor = db) => {
    if (!rows.length) return [];
    return await executor
        .insert(notifications)
        .values(rows)
        .returning(baseSelection);
};

export const findNotificationsByUserId = async (userId, filters = {}) => {
    const safeLimit = Math.min(Math.max(Number(filters.limit) || 20, 1), 100);
    const safeOffset = Math.max(Number(filters.offset) || 0, 0);
    const conditions = [eq(notifications.userId, userId)];

    if (typeof filters.isRead === 'boolean') {
        conditions.push(eq(notifications.isRead, filters.isRead));
    }
    if (filters.type) {
        conditions.push(eq(notifications.type, filters.type));
    }

    const direction = filters.sortOrder === 'asc' ? asc : desc;

    return await db
        .select(baseSelection)
        .from(notifications)
        .where(and(...conditions))
        .orderBy(direction(notifications.createdAt), desc(notifications.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);
};

export const countUnreadNotificationsByUserId = async (userId) => {
    const [row] = await db
        .select({ count: sql`count(*)::int` })
        .from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return row?.count ?? 0;
};

export const findNotificationById = async (id) => {
    const [row] = await db
        .select(baseSelection)
        .from(notifications)
        .where(eq(notifications.id, id))
        .limit(1);
    return row || null;
};

export const markNotificationAsRead = async (id, userId) => {
    const [row] = await db
        .update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId), eq(notifications.isRead, false)))
        .returning(baseSelection);

    if (row) return row;

    // If already read, return it only when owned by user
    const [existing] = await db
        .select(baseSelection)
        .from(notifications)
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
        .limit(1);
    return existing || null;
};

export const markAllNotificationsAsRead = async (userId) => {
    const result = await db
        .update(notifications)
        .set({ isRead: true, readAt: new Date() })
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
        .returning({ id: notifications.id });
    return result.length;
};

export const deleteNotificationById = async (id, userId) => {
    const [row] = await db
        .delete(notifications)
        .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
        .returning({ id: notifications.id });
    return row || null;
};
