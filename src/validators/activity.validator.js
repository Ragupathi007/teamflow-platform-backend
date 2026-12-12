import { z } from 'zod';

export const listActivityQuerySchema = z.object({
    workspaceId: z.string().uuid('Invalid workspace ID').optional(),
    projectId: z.string().uuid('Invalid project ID').optional(),
    entityType: z.string().trim().max(30).optional(),
    limit: z.coerce.number().int().min(1).max(100).default(30).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});
