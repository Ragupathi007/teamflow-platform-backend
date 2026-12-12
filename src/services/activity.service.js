import { findActivityLogsForUser } from '../repositories/activity.repository.js';

export const listActivityService = async (userId, query = {}) => {
    return await findActivityLogsForUser(userId, query);
};
