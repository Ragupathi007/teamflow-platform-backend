import path from 'node:path';
import { fileURLToPath } from 'node:url';
import swaggerJsdoc from 'swagger-jsdoc';

import { env } from './env.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'TeamFlow API',
            version: '1.0.0',
            description:
                'REST API documentation for the TeamFlow project management backend.'
        },
        servers: [
            {
                url: env.BASE_URL,
                description: 'Local development server'
            }
        ],
        tags: [
            {
                name: 'Auth',
                description: 'Authentication endpoints'
            },
            {
                name: 'Users',
                description: 'User profile endpoints'
            },
            {
                name: 'Workspaces',
                description: 'Workspace management endpoints'
            },
            {
                name: 'Workspace Members',
                description: 'Workspace membership and role management endpoints'
            },
            {
                name: 'Projects',
                description: 'Project management endpoints'
            },
            {
                name: 'Project Members',
                description: 'Project membership and role management endpoints'
            },
            {
                name: 'Issues',
                description: 'Issue management endpoints'
            },
            {
                name: 'Comments',
                description: 'Issue comment endpoints'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            },
            schemas: {
                RegisterRequest: {
                    type: 'object',
                    required: ['name', 'email', 'password'],
                    properties: {
                        name: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 100,
                            example: 'Ada Lovelace',
                            description:
                                'User display name. Stored in the users.name column.'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            maxLength: 255,
                            example: 'ada@example.com',
                            description:
                                'Unique email address. Stored in the users.email column.'
                        },
                        password: {
                            type: 'string',
                            format: 'password',
                            minLength: 8,
                            example: 'strongPassword123',
                            description:
                                'Plain-text password sent by the client. It is hashed before being stored in users.password_hash.'
                        }
                    }
                },
                User: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            example: '0f8fad5b-d9cb-469f-a165-70867728950e'
                        },
                        name: {
                            type: 'string',
                            example: 'Ada Lovelace'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'ada@example.com'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-24T12:00:00.000Z',
                            description:
                                'Creation timestamp. Stored in the users.created_at column.'
                        }
                    }
                },
                UpdateUserRequest: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        name: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 100,
                            example: 'Ada Lovelace',
                            description:
                                'New display name. Stored in the users.name column.'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            maxLength: 255,
                            example: 'ada@example.com',
                            description:
                                'New unique email address. Stored in the users.email column.'
                        }
                    }
                },
                UpdatedUser: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            example: '0f8fad5b-d9cb-469f-a165-70867728950e'
                        },
                        name: {
                            type: 'string',
                            example: 'Ada Lovelace'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'ada@example.com'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-24T12:00:00.000Z'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-24T12:30:00.000Z',
                            description:
                                'Last update timestamp. Stored in the users.updated_at column.'
                        }
                    }
                },
                UpdateMeResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Profile updated successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/UpdatedUser'
                        }
                    }
                },
                GetUserResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'User profile retrieved successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/User'
                        }
                    }
                },
                Workspace: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            example: '6a1f2c3d-4b5e-6789-abcd-ef0123456789'
                        },
                        name: {
                            type: 'string',
                            maxLength: 150,
                            example: 'Engineering Team'
                        },
                        slug: {
                            type: 'string',
                            maxLength: 100,
                            example: 'engineering-team',
                            description:
                                'URL-friendly identifier generated from the workspace name. Stored in the workspaces.slug column.'
                        },
                        description: {
                            type: 'string',
                            maxLength: 1000,
                            nullable: true,
                            example: 'Workspace for engineering projects'
                        },
                        createdBy: {
                            type: 'string',
                            format: 'uuid',
                            example: '0f8fad5b-d9cb-469f-a165-70867728950e',
                            description:
                                'ID of the user who created the workspace. Stored in the workspaces.created_by column.'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-25T09:00:00.000Z'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-25T09:00:00.000Z'
                        }
                    }
                },
                WorkspaceWithRole: {
                    allOf: [
                        {
                            $ref: '#/components/schemas/Workspace'
                        },
                        {
                            type: 'object',
                            properties: {
                                role: {
                                    type: 'string',
                                    enum: ['owner', 'admin', 'member'],
                                    example: 'owner',
                                    description:
                                        'The current user\'s role in the workspace.'
                                }
                            }
                        }
                    ]
                },
                CreateWorkspaceRequest: {
                    type: 'object',
                    required: ['name'],
                    properties: {
                        name: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 150,
                            example: 'Engineering Team',
                            description:
                                'Workspace name. A URL-friendly slug is generated from it.'
                        },
                        description: {
                            type: 'string',
                            maxLength: 1000,
                            example: 'Workspace for engineering projects'
                        }
                    }
                },
                UpdateWorkspaceRequest: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        name: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 150,
                            example: 'Engineering Department',
                            description:
                                'New workspace name. The slug is not regenerated.'
                        },
                        description: {
                            type: 'string',
                            maxLength: 1000,
                            nullable: true,
                            example: 'Updated workspace description'
                        }
                    }
                },
                CreateWorkspaceResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace created successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/Workspace'
                        }
                    }
                },
                GetWorkspacesResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspaces retrieved successfully'
                        },
                        data: {
                            type: 'array',
                            items: {
                                $ref: '#/components/schemas/WorkspaceWithRole'
                            }
                        }
                    }
                },
                GetWorkspaceResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace retrieved successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/Workspace'
                        }
                    }
                },
                UpdateWorkspaceResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace updated successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/Workspace'
                        }
                    }
                },
                DeleteWorkspaceResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace deleted successfully'
                        }
                    }
                },
                AddWorkspaceMemberRequest: {
                    type: 'object',
                    required: ['email'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'grace@example.com',
                            description:
                                'Email of an existing registered user to add to the workspace.'
                        },
                        role: {
                            type: 'string',
                            enum: ['admin', 'member'],
                            default: 'member',
                            example: 'member',
                            description:
                                'Role assigned to the new member. Only the workspace owner can assign admin.'
                        }
                    }
                },
                UpdateWorkspaceMemberRequest: {
                    type: 'object',
                    required: ['role'],
                    properties: {
                        role: {
                            type: 'string',
                            enum: ['admin', 'member'],
                            example: 'admin',
                            description:
                                'New role for the membership. The owner role cannot be changed here.'
                        }
                    }
                },
                WorkspaceMember: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            example: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
                            description:
                                'ID of the workspace membership record.'
                        },
                        workspaceId: {
                            type: 'string',
                            format: 'uuid',
                            example: '6a1f2c3d-4b5e-6789-abcd-ef0123456789'
                        },
                        userId: {
                            type: 'string',
                            format: 'uuid',
                            example: '0f8fad5b-d9cb-469f-a165-70867728950e'
                        },
                        name: {
                            type: 'string',
                            example: 'Grace Hopper'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'grace@example.com'
                        },
                        role: {
                            type: 'string',
                            enum: ['owner', 'admin', 'member'],
                            example: 'member'
                        },
                        joinedAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-25T09:00:00.000Z'
                        }
                    }
                },
                AddWorkspaceMemberResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace member added successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/WorkspaceMember'
                        }
                    }
                },
                GetWorkspaceMembersResponse: {
                    type: 'object',
                    required: ['success', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        data: {
                            type: 'array',
                            items: {
                                $ref: '#/components/schemas/WorkspaceMember'
                            }
                        }
                    }
                },
                GetWorkspaceMemberResponse: {
                    type: 'object',
                    required: ['success', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        data: {
                            $ref: '#/components/schemas/WorkspaceMember'
                        }
                    }
                },
                UpdateWorkspaceMemberResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace member role updated successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/WorkspaceMember'
                        }
                    }
                },
                RemoveWorkspaceMemberResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Workspace member removed successfully'
                        }
                    }
                },
                Project: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            example: '9b0f2e1a-3c4d-5e6f-8a9b-0c1d2e3f4a5b'
                        },
                        workspaceId: {
                            type: 'string',
                            format: 'uuid',
                            example: '6a1f2c3d-4b5e-6789-abcd-ef0123456789'
                        },
                        name: {
                            type: 'string',
                            example: 'Website Redesign'
                        },
                        key: {
                            type: 'string',
                            example: 'WEB',
                            description:
                                'Short project key, unique within a workspace.'
                        },
                        description: {
                            type: 'string',
                            nullable: true,
                            example: 'Marketing website rebuild'
                        },
                        createdBy: {
                            type: 'string',
                            format: 'uuid',
                            example: '0f8fad5b-d9cb-469f-a165-70867728950e'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-25T09:00:00.000Z'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2026-11-25T09:00:00.000Z'
                        }
                    }
                },
                CreateProjectRequest: {
                    type: 'object',
                    required: ['name', 'key'],
                    properties: {
                        name: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 150,
                            example: 'Website Redesign'
                        },
                        key: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 10,
                            example: 'WEB',
                            description:
                                'Trimmed and uppercased by the server before saving.'
                        },
                        description: {
                            type: 'string',
                            maxLength: 1000,
                            example: 'Marketing website rebuild'
                        }
                    }
                },
                UpdateProjectRequest: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        name: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 150,
                            example: 'Website Redesign v2'
                        },
                        key: {
                            type: 'string',
                            minLength: 2,
                            maxLength: 10,
                            example: 'WEB2'
                        },
                        description: {
                            type: 'string',
                            maxLength: 1000,
                            nullable: true,
                            example: 'Updated scope'
                        }
                    }
                },
                CreateProjectResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project created successfully' },
                        data: { $ref: '#/components/schemas/Project' }
                    }
                },
                GetProjectsResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Projects retrieved successfully' },
                        data: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/Project' }
                        }
                    }
                },
                GetProjectResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project retrieved successfully' },
                        data: { $ref: '#/components/schemas/Project' }
                    }
                },
                UpdateProjectResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project updated successfully' },
                        data: { $ref: '#/components/schemas/Project' }
                    }
                },
                DeleteProjectResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project deleted successfully' }
                    }
                },
                ProjectMember: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid', example: 'd1e2f3a4-b5c6-7890-abcd-ef0123456789' },
                        projectId: { type: 'string', format: 'uuid', example: '9b0f2e1a-3c4d-5e6f-8a9b-0c1d2e3f4a5b' },
                        userId: { type: 'string', format: 'uuid', example: '0f8fad5b-d9cb-469f-a165-70867728950e' },
                        name: { type: 'string', example: 'Grace Hopper' },
                        email: { type: 'string', format: 'email', example: 'grace@example.com' },
                        role: { type: 'string', enum: ['lead', 'admin', 'member', 'viewer'], example: 'member' },
                        joinedAt: { type: 'string', format: 'date-time', example: '2026-11-25T09:00:00.000Z' }
                    }
                },
                AddProjectMemberRequest: {
                    type: 'object',
                    required: ['email'],
                    properties: {
                        email: { type: 'string', format: 'email', example: 'grace@example.com' },
                        role: { type: 'string', enum: ['lead', 'admin', 'member', 'viewer'], default: 'member', example: 'member' }
                    }
                },
                UpdateProjectMemberRequest: {
                    type: 'object',
                    required: ['role'],
                    properties: {
                        role: { type: 'string', enum: ['lead', 'admin', 'member', 'viewer'], example: 'viewer' }
                    }
                },
                AddProjectMemberResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project member added successfully' },
                        data: { $ref: '#/components/schemas/ProjectMember' }
                    }
                },
                GetProjectMembersResponse: {
                    type: 'object',
                    required: ['success', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        data: { type: 'array', items: { $ref: '#/components/schemas/ProjectMember' } }
                    }
                },
                GetProjectMemberResponse: {
                    type: 'object',
                    required: ['success', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        data: { $ref: '#/components/schemas/ProjectMember' }
                    }
                },
                UpdateProjectMemberResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project member role updated successfully' },
                        data: { $ref: '#/components/schemas/ProjectMember' }
                    }
                },
                RemoveProjectMemberResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Project member removed successfully' }
                    }
                },
                Issue: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        projectId: { type: 'string', format: 'uuid' },
                        issueNumber: { type: 'integer', example: 12 },
                        title: { type: 'string', example: 'Fix login redirect' },
                        description: { type: 'string', nullable: true, example: 'Fix the authentication redirect issue' },
                        type: { type: 'string', enum: ['task', 'bug', 'story', 'epic'], example: 'bug' },
                        status: { type: 'string', enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'], example: 'todo' },
                        priority: { type: 'string', enum: ['lowest', 'low', 'medium', 'high', 'highest'], example: 'high' },
                        reporterId: { type: 'string', format: 'uuid' },
                        assigneeId: { type: 'string', format: 'uuid', nullable: true },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    }
                },
                CreateIssueRequest: {
                    type: 'object',
                    required: ['title'],
                    properties: {
                        title: { type: 'string', minLength: 1, maxLength: 255, example: 'Fix login redirect' },
                        description: { type: 'string', nullable: true, example: 'Fix the authentication redirect issue' },
                        type: { type: 'string', enum: ['task', 'bug', 'story', 'epic'], example: 'bug' },
                        status: { type: 'string', enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'], example: 'todo' },
                        priority: { type: 'string', enum: ['lowest', 'low', 'medium', 'high', 'highest'], example: 'high' },
                        assigneeId: { type: 'string', format: 'uuid', nullable: true }
                    }
                },
                UpdateIssueRequest: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        title: { type: 'string', minLength: 1, maxLength: 255 },
                        description: { type: 'string', nullable: true },
                        type: { type: 'string', enum: ['task', 'bug', 'story', 'epic'] },
                        status: { type: 'string', enum: ['backlog', 'todo', 'in_progress', 'in_review', 'done'] },
                        priority: { type: 'string', enum: ['lowest', 'low', 'medium', 'high', 'highest'] },
                        assigneeId: { type: 'string', format: 'uuid', nullable: true }
                    }
                },
                IssueResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Issue retrieved successfully' },
                        data: { $ref: '#/components/schemas/Issue' }
                    }
                },
                IssuesListResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Issues retrieved successfully' },
                        data: { type: 'array', items: { $ref: '#/components/schemas/Issue' } }
                    }
                },
                Comment: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        issueId: { type: 'string', format: 'uuid' },
                        userId: { type: 'string', format: 'uuid' },
                        content: { type: 'string', example: 'We should fix the redirect logic.' },
                        authorName: { type: 'string', example: 'Grace Hopper' },
                        authorEmail: { type: 'string', format: 'email', example: 'grace@example.com' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' }
                    }
                },
                CreateCommentRequest: {
                    type: 'object',
                    required: ['content'],
                    properties: {
                        content: { type: 'string', minLength: 1, maxLength: 5000, example: 'We should fix the redirect logic.' }
                    }
                },
                UpdateCommentRequest: {
                    type: 'object',
                    minProperties: 1,
                    properties: {
                        content: { type: 'string', minLength: 1, maxLength: 5000 }
                    }
                },
                CommentResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Comment created successfully' },
                        data: { $ref: '#/components/schemas/Comment' }
                    }
                },
                CommentsListResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Comments retrieved successfully' },
                        data: { type: 'array', items: { $ref: '#/components/schemas/Comment' } }
                    }
                },
                DeleteCommentResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Comment deleted successfully' }
                    }
                },
                RegisterResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'User registered successfully'
                        },
                        data: {
                            $ref: '#/components/schemas/User'
                        }
                    }
                },
                LoginRequest: {
                    type: 'object',
                    required: ['email', 'password'],
                    properties: {
                        email: {
                            type: 'string',
                            format: 'email',
                            maxLength: 255,
                            example: 'ada@example.com',
                            description:
                                'Registered email address. Matched against the users.email column.'
                        },
                        password: {
                            type: 'string',
                            format: 'password',
                            minLength: 1,
                            example: 'strongPassword123',
                            description:
                                'Plain-text password. It is compared with the hashed value in users.password_hash.'
                        }
                    }
                },
                LoginUser: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            format: 'uuid',
                            example: '0f8fad5b-d9cb-469f-a165-70867728950e'
                        },
                        name: {
                            type: 'string',
                            example: 'Ada Lovelace'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            example: 'ada@example.com'
                        }
                    }
                },
                LoginResponse: {
                    type: 'object',
                    required: ['success', 'message', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example: 'Login successful'
                        },
                        data: {
                            type: 'object',
                            required: ['token', 'user'],
                            properties: {
                                token: {
                                    type: 'string',
                                    description:
                                        'Signed JWT. Send it as `Authorization: Bearer <token>`.',
                                    example:
                                        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example.signature'
                                },
                                user: {
                                    $ref: '#/components/schemas/LoginUser'
                                }
                            }
                        }
                    }
                },
                GetMeResponse: {
                    type: 'object',
                    required: ['success', 'data'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        data: {
                            $ref: '#/components/schemas/User'
                        }
                    }
                },
                LogoutResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        message: {
                            type: 'string',
                            example:
                                'Logout successful. Please remove your authentication token.'
                        }
                    }
                },
                Notification: {
                    type: 'object',
                    properties: {
                        id: { type: 'string', format: 'uuid' },
                        userId: { type: 'string', format: 'uuid' },
                        type: { type: 'string', example: 'ISSUE_ASSIGNED' },
                        title: { type: 'string', example: 'Issue assigned to you' },
                        message: { type: 'string', example: 'You were assigned to PROJ-12' },
                        entityType: { type: 'string', example: 'issue' },
                        entityId: { type: 'string', format: 'uuid' },
                        isRead: { type: 'boolean', example: false },
                        createdAt: { type: 'string', format: 'date-time' },
                        readAt: { type: 'string', format: 'date-time', nullable: true }
                    }
                },
                NotificationsListResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Notifications retrieved successfully' },
                        data: { type: 'array', items: { $ref: '#/components/schemas/Notification' } }
                    }
                },
                NotificationResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Notification marked as read' },
                        data: { $ref: '#/components/schemas/Notification' }
                    }
                },
                NotificationUnreadCountResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Unread notification count retrieved successfully' },
                        data: {
                            type: 'object',
                            properties: { unreadCount: { type: 'integer', example: 3 } }
                        }
                    }
                },
                NotificationReadAllResponse: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: true },
                        message: { type: 'string', example: 'Notifications marked as read' },
                        data: {
                            type: 'object',
                            properties: { updatedCount: { type: 'integer', example: 3 } }
                        }
                    }
                },
                UnauthorizedErrorResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'Invalid email or password'
                        }
                    }
                },
                ForbiddenErrorResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example:
                                'You do not have access to this workspace'
                        }
                    }
                },
                NotFoundErrorResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'User not found'
                        }
                    }
                },
                ValidationErrorResponse: {
                    type: 'object',
                    required: ['success', 'message', 'errors'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'Validation failed'
                        },
                        errors: {
                            type: 'array',
                            items: {
                                type: 'object',
                                required: ['field', 'message'],
                                properties: {
                                    field: {
                                        type: 'string',
                                        example: 'email'
                                    },
                                    message: {
                                        type: 'string',
                                        example:
                                            'Please provide a valid email address'
                                    }
                                }
                            }
                        }
                    }
                },
                ConflictErrorResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'Email is already registered'
                        }
                    }
                },
                ServerErrorResponse: {
                    type: 'object',
                    required: ['success', 'message'],
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'Internal server error'
                        }
                    }
                }
            }
        }
    },
    apis: [path.join(currentDirectory, '../docs/*.docs.js')]
};

export const swaggerSpec = swaggerJsdoc(swaggerOptions);

export default swaggerSpec;
