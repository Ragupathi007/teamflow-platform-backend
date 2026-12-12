import { z } from 'zod';

export const commentIssueIdParamsSchema = z.object({
    issueId: z.string().uuid('Invalid issue ID')
});

export const commentIdParamsSchema = z.object({
    commentId: z.string().uuid('Invalid comment ID')
});

export const createCommentSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, 'Comment content is required')
        .max(5000, 'Comment cannot exceed 5000 characters')
});

export const updateCommentSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, 'Comment content is required')
        .max(5000, 'Comment cannot exceed 5000 characters')
        .optional()
}).refine(
    (data) => Object.keys(data).length > 0,
    {
        message: 'At least one field must be provided'
    }
);

export const listCommentsQuerySchema = z.object({
    search: z.string().trim().max(255, 'Search cannot exceed 255 characters').optional(),
    sortBy: z.enum(['createdAt', 'updatedAt']).optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('asc'),
    limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});
