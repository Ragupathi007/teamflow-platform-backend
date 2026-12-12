import { listActivityService } from '../services/activity.service.js';

export const listActivity = async (req, res, next) => {
    try {
        const items = await listActivityService(
            req.user.id,
            req.validatedQuery ?? req.query
        );
        return res.status(200).json({
            success: true,
            message: 'Activity logs retrieved successfully',
            data: items
        });
    } catch (error) {
        next(error);
    }
};
