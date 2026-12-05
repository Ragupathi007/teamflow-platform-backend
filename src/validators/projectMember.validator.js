import { z } from 'zod';

const projectRoleSchema = z.enum(['lead', 'admin', 'member', 'viewer']);

// Add project member
export const addProjectMemberSchema = z.object({
    email: z
        .string()
        .trim()
        .email('Please provide a valid email address')
        .toLowerCase(),

    role: projectRoleSchema.default('member')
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
