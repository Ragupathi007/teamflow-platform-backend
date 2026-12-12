import { z } from 'zod';

// Workspace ID param (used by nested project routes)
export const workspaceProjectParamsSchema = z.object({
    workspaceId: z.string().uuid('Invalid workspace ID')
});

// Project ID param (used by flat project routes)
export const projectIdParamSchema = z.object({
    id: z.string().uuid('Invalid project ID')
});

// Create project
export const createProjectSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, 'Project name must contain at least 2 characters')
        .max(150, 'Project name cannot exceed 150 characters'),

    key: z
        .string()
        .trim()
        .min(2, 'Project key must contain at least 2 characters')
        .max(10, 'Project key cannot exceed 10 characters')
        .transform((value) => value.toUpperCase()),

    description: z
        .string()
        .trim()
        .max(1000, 'Description cannot exceed 1000 characters')
        .optional()
});

// Update project
export const updateProjectSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, 'Project name must contain at least 2 characters')
        .max(150, 'Project name cannot exceed 150 characters')
        .optional(),

    key: z
        .string()
        .trim()
        .min(2, 'Project key must contain at least 2 characters')
        .max(10, 'Project key cannot exceed 10 characters')
        .transform((value) => value.toUpperCase())
        .optional(),

    description: z
        .string()
        .trim()
        .max(1000, 'Description cannot exceed 1000 characters')
        .nullable()
        .optional()
}).refine(
    (data) => Object.keys(data).length > 0,
    {
        message: 'At least one field must be provided'
    }
);


export const listProjectsQuerySchema = z.object({
    workspaceId: z.string().uuid('Invalid workspace ID').optional(),
    search: z.string().trim().max(150, 'Search cannot exceed 150 characters').optional(),
    sortBy: z.enum(['createdAt', 'updatedAt']).optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});
