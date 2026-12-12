import { z } from 'zod';

export const notificationIdParamsSchema = z.object({
    id: z.string().uuid('Invalid notification ID')
});

export const listNotificationsQuerySchema = z.object({
    isRead: z.enum(['true', 'false']).optional().transform((v) => {
        if (v === undefined) return undefined;
        return v === 'true';
    }),
    type: z.enum([
        'WORKSPACE_MEMBER_ADDED',
        'WORKSPACE_ROLE_CHANGED',
        'WORKSPACE_MEMBER_REMOVED',
        'PROJECT_MEMBER_ADDED',
        'PROJECT_ROLE_CHANGED',
        'PROJECT_MEMBER_REMOVED',
        'ISSUE_ASSIGNED',
        'ISSUE_REASSIGNED',
        'ISSUE_STATUS_CHANGED',
        'ISSUE_PRIORITY_CHANGED',
        'ISSUE_UPDATED',
        'COMMENT_ADDED',
        'USER_MENTIONED'
    ]).optional(),
    sortBy: z.enum(['createdAt']).optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    limit: z.coerce.number().int().min(1).max(100).default(20).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});
