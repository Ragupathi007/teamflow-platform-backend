import { Router } from 'express';

import {
    createIssue,
    deleteIssue,
    getAllIssues,
    getIssueById,
    getProjectIssues,
    updateIssue
} from '../controllers/issue.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
    createIssueSchema,
    issueIdParamSchema,
    listAllIssuesQuerySchema,
    listIssuesQuerySchema,
    projectIssueParamsSchema,
    updateIssueSchema
} from '../validators/issue.validator.js';

export const projectIssueRouter = Router();
export const issueRouter = Router();

projectIssueRouter.use(authenticate);
issueRouter.use(authenticate);

projectIssueRouter.post(
    '/:projectId/issues',
    validate(projectIssueParamsSchema, 'params'),
    validate(createIssueSchema),
    createIssue
);

projectIssueRouter.get(
    '/:projectId/issues',
    validate(projectIssueParamsSchema, 'params'),
    validate(listIssuesQuerySchema, 'query'),
    getProjectIssues
);

issueRouter.get(
    '/',
    validate(listAllIssuesQuerySchema, 'query'),
    getAllIssues
);

issueRouter.get(
    '/:id',
    validate(issueIdParamSchema, 'params'),
    getIssueById
);

issueRouter.patch(
    '/:id',
    validate(issueIdParamSchema, 'params'),
    validate(updateIssueSchema),
    updateIssue
);

issueRouter.delete(
    '/:id',
    validate(issueIdParamSchema, 'params'),
    deleteIssue
);
