import { Router } from 'express';

import {
    createProject,
    getUserProjects,
    getWorkspaceProjects,
    getProjectById,
    updateProject,
    deleteProject
} from '../controllers/project.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

import {
    workspaceProjectParamsSchema,
    projectIdParamSchema,
    createProjectSchema,
    listProjectsQuerySchema,
    updateProjectSchema
} from '../validators/project.validator.js';

export const workspaceProjectRouter = Router();
export const projectRouter = Router();

// All project routes require authentication
workspaceProjectRouter.use(authenticate);
projectRouter.use(authenticate);

// 1. Create project in a workspace
workspaceProjectRouter.post(
    '/:workspaceId/projects',
    validate(workspaceProjectParamsSchema, 'params'),
    validate(createProjectSchema),
    createProject
);

// 2. Get all projects in a workspace
workspaceProjectRouter.get(
    '/:workspaceId/projects',
    validate(workspaceProjectParamsSchema, 'params'),
    validate(listProjectsQuerySchema, 'query'),
    getWorkspaceProjects
);

// 2b. Get all projects across user's workspaces
projectRouter.get(
    '/',
    validate(listProjectsQuerySchema, 'query'),
    getUserProjects
);

// 3. Get project by ID
projectRouter.get(
    '/:id',
    validate(projectIdParamSchema, 'params'),
    getProjectById
);

// 4. Update project
projectRouter.patch(
    '/:id',
    validate(projectIdParamSchema, 'params'),
    validate(updateProjectSchema),
    updateProject
);

// 5. Delete project
projectRouter.delete(
    '/:id',
    validate(projectIdParamSchema, 'params'),
    deleteProject
);
