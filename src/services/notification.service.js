import { AppError } from '../utils/AppError.js';
import {
    countUnreadNotificationsByUserId,
    deleteNotificationById,
    findNotificationById,
    findNotificationsByUserId,
    markAllNotificationsAsRead,
    markNotificationAsRead
} from '../repositories/notification.repository.js';

export const listNotificationsService = async (userId, query) => {
    return await findNotificationsByUserId(userId, query);
};

export const getUnreadNotificationCountService = async (userId) => {
    const unreadCount = await countUnreadNotificationsByUserId(userId);
    return { unreadCount };
};

export const markNotificationReadService = async (notificationId, userId) => {
    const existing = await findNotificationById(notificationId);
    if (!existing || existing.userId !== userId) {
        throw new AppError('Notification not found', 404);
    }

    const updated = await markNotificationAsRead(notificationId, userId);
    return updated || existing;
};

export const markAllNotificationsReadService = async (userId) => {
    const updatedCount = await markAllNotificationsAsRead(userId);
    return { updatedCount };
};

export const deleteNotificationService = async (notificationId, userId) => {
    const deleted = await deleteNotificationById(notificationId, userId);
    if (!deleted) {
        throw new AppError('Notification not found', 404);
    }
    return deleted;
};
