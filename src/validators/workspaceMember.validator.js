import { z } from 'zod';

// Add workspace member
export const addWorkspaceMemberSchema = z.object({
    userId: z.string().uuid('Invalid user ID').optional(),
    email: z
        .string()
        .trim()
        .email('Please provide a valid email address')
        .toLowerCase()
        .optional(),

    role: z
        .enum(['admin', 'member'])
        .default('member')
}).refine((data) => data.userId || data.email, {
    message: 'Either userId or email is required',
    path: ['userId']
});

// Update workspace member role
export const updateWorkspaceMemberSchema = z.object({
    role: z.enum(
        ['admin', 'member'],
        {
            error: 'Role must be admin or member'
        }
    )
});

// Validate workspace ID
export const workspaceMemberParamsSchema = z.object({
    workspaceId: z.string().uuid('Invalid workspace ID')
});

// Validate workspace ID and membership ID
export const workspaceMemberIdParamsSchema = z.object({
    workspaceId: z.string().uuid('Invalid workspace ID'),
    memberId: z.string().uuid('Invalid membership ID')
});


export const listWorkspaceMembersQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});
