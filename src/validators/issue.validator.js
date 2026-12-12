import { z } from 'zod';

const issueTypeSchema = z.enum(['task', 'bug', 'story', 'epic']);
const issueStatusSchema = z.enum(['backlog', 'todo', 'in_progress', 'in_review', 'done']);
const issuePrioritySchema = z.enum(['lowest', 'low', 'medium', 'high', 'highest']);
const issueSortBySchema = z.enum(['createdAt', 'updatedAt', 'priority']);
const sortOrderSchema = z.enum(['asc', 'desc']);

export const projectIssueParamsSchema = z.object({
    projectId: z.string().uuid('Invalid project ID')
});

export const issueIdParamSchema = z.object({
    id: z.string().uuid('Invalid issue ID')
});

export const createIssueSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, 'Issue title is required') 
        .max(255, 'Issue title cannot exceed 255 characters'),
    description: z
        .string()
        .trim()
        .max(5000, 'Description cannot exceed 5000 characters')
        .nullable()
        .optional(),
    type: issueTypeSchema.optional(),
    status: issueStatusSchema.optional(),
    priority: issuePrioritySchema.optional(),
    assigneeId: z.string().uuid('Invalid assignee ID').nullable().optional()
});

export const updateIssueSchema = z.object({
    title: z
        .string()
        .trim()
        .min(1, 'Issue title is required')
        .max(255, 'Issue title cannot exceed 255 characters')
        .optional(),
    description: z
        .string()
        .trim()
        .max(5000, 'Description cannot exceed 5000 characters')
        .nullable()
        .optional(),
    type: issueTypeSchema.optional(),
    status: issueStatusSchema.optional(),
    priority: issuePrioritySchema.optional(),
    assigneeId: z.string().uuid('Invalid assignee ID').nullable().optional()
}).refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided'
});

export const listIssuesQuerySchema = z.object({
    status: issueStatusSchema.optional(),
    type: issueTypeSchema.optional(),
    priority: issuePrioritySchema.optional(),
    assigneeId: z.string().uuid('Invalid assignee ID').optional(),
    reporterId: z.string().uuid('Invalid reporter ID').optional(),
    search: z.string().trim().max(255, 'Search cannot exceed 255 characters').optional(),
    sortBy: issueSortBySchema.optional().default('createdAt'),
    sortOrder: sortOrderSchema.optional().default('desc'),
    limit: z.coerce.number().int().min(1).max(100).default(50).optional(),
    offset: z.coerce.number().int().min(0).default(0).optional()
});

export const listAllIssuesQuerySchema = listIssuesQuerySchema.extend({
    workspaceId: z.string().uuid('Invalid workspace ID').optional(),
    projectId: z.string().uuid('Invalid project ID').optional()
});
