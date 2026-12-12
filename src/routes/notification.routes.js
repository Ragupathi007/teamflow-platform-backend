import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
    deleteNotification,
    getUnreadNotificationCount,
    listNotifications,
    markAllNotificationsRead,
    markNotificationRead
} from '../controllers/notification.controller.js';
import { listNotificationsQuerySchema, notificationIdParamsSchema } from '../validators/notification.validator.js';

const notificationRouter = Router();

notificationRouter.use(authenticate);

notificationRouter.get('/', validate(listNotificationsQuerySchema, 'query'), listNotifications);
notificationRouter.get('/unread-count', getUnreadNotificationCount);
notificationRouter.patch('/read-all', markAllNotificationsRead);
notificationRouter.patch('/:id/read', validate(notificationIdParamsSchema, 'params'), markNotificationRead);
notificationRouter.delete('/:id', validate(notificationIdParamsSchema, 'params'), deleteNotification);

export default notificationRouter;
