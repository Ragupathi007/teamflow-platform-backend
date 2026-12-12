import {
    deleteNotificationService,
    getUnreadNotificationCountService,
    listNotificationsService,
    markAllNotificationsReadService,
    markNotificationReadService
} from '../services/notification.service.js';

export const listNotifications = async (req, res, next) => {
    try {
        const data = await listNotificationsService(req.user.id, req.validatedQuery ?? req.query);
        return res.status(200).json({
            success: true,
            message: 'Notifications retrieved successfully',
            data
        });
    } catch (error) {
        next(error);
    }
};

export const getUnreadNotificationCount = async (req, res, next) => {
    try {
        const data = await getUnreadNotificationCountService(req.user.id);
        return res.status(200).json({
            success: true,
            message: 'Unread notification count retrieved successfully',
            data
        });
    } catch (error) {
        next(error);
    }
};

export const markNotificationRead = async (req, res, next) => {
    try {
        const data = await markNotificationReadService(req.params.id, req.user.id);
        return res.status(200).json({
            success: true,
            message: 'Notification marked as read',
            data
        });
    } catch (error) {
        next(error);
    }
};

export const markAllNotificationsRead = async (req, res, next) => {
    try {
        const data = await markAllNotificationsReadService(req.user.id);
        return res.status(200).json({
            success: true,
            message: 'Notifications marked as read',
            data
        });
    } catch (error) {
        next(error);
    }
};

export const deleteNotification = async (req, res, next) => {
    try {
        await deleteNotificationService(req.params.id, req.user.id);
        return res.status(200).json({
            success: true,
            message: 'Notification deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};
