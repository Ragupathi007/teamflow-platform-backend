import { getDashboardSummaryData } from '../repositories/dashboard.repository.js';

export const getDashboardSummaryService = async (userId) => {
    return await getDashboardSummaryData(userId);
};
