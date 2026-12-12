import { z } from 'zod';

const projectRoleSchema = z.enum(['lead', 'admin', 'member', 'viewer']);

// Add project member (supports selecting an existing workspace member by userId)
export const addProjectMemberSchema = z.object({
    email: z
        .string()
        .trim()
        .email('Please provide a valid email address')
        .toLowerCase()
        .optional(),
    userId: z.string().uuid('Invalid user ID').optional(),
    role: projectRoleSchema.default('member')
}).refine((data) => Boolean(data.email || data.userId), {
    message: 'Select a workspace member'
});

// Update project member role
export const updateProjectMemberSchema = z.object({
    role: projectRoleSchema
}).refine((data) => Boolean(data.role), {
    message: 'Role is required'
});

// Validate project ID
export const projectMemberParamsSchema = z.object({
    projectId: z.string().uuid('Invalid project ID')
});

// Validate project ID and membership ID
export const projectMemberIdParamsSchema = z.object({
    projectId: z.string().uuid('Invalid project ID'),
    memberId: z.string().uuid('Invalid membership ID')
});


export const listProjectMembersQuerySchema = z.object({
    search: z.string().trim().max(100, 'Search cannot exceed 100 characters').optional(),
    role: z.enum(['lead', 'admin', 'member', 'viewer']).optional(),
    sortBy: z.enum(['joinedAt']).optional().default('joinedAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
    limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});
