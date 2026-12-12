import { createNotifications } from '../repositories/notification.repository.js';
import { createActivityLog } from '../repositories/activity.repository.js';
import { emitToUser } from '../utils/socket.js';

/**
 * Persist notifications in PostgreSQL and emit Socket.IO `notification:new`
 * events to each recipient's private room after persistence succeeds.
 * Never throws so notification delivery cannot break primary business mutations.
 */
export const dispatchNotifications = async (actorId, candidates = []) => {
    try {
        const seen = new Set();
        const rowsToInsert = [];

        for (const item of candidates) {
            if (!item?.userId) continue;
            // Never notify a user about their own action
            if (actorId && item.userId === actorId) continue;

            const dedupeKey = `${item.userId}:${item.type}:${item.entityType}:${item.entityId}`;
            if (seen.has(dedupeKey)) continue;
            seen.add(dedupeKey);

            rowsToInsert.push({
                userId: item.userId,
                type: item.type,
                title: item.title,
                message: item.message,
                entityType: item.entityType,
                entityId: item.entityId
            });
        }

        if (!rowsToInsert.length) return [];

        const created = await createNotifications(rowsToInsert);
        for (const notification of created) {
            emitToUser(notification.userId, 'notification:new', notification);
        }
        return created;
    } catch (error) {
        console.error('Failed to dispatch notifications:', error.message);
        return [];
    }
};

/**
 * Record an activity log entry safely after business mutations commit.
 */
export const recordActivity = async (data) => {
    try {
        return await createActivityLog(data);
    } catch (error) {
        console.error('Failed to record activity log:', error.message);
        return null;
    }
};
