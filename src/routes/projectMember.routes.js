import { Router } from 'express';

import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

import {
    addProjectMemberSchema,
    listProjectMembersQuerySchema,
    updateProjectMemberSchema,
    projectMemberParamsSchema,
    projectMemberIdParamsSchema
} from '../validators/projectMember.validator.js';

import {
    addMember,
    getMembers,
    getMemberById,
    updateMember,
    removeMember
} from '../controllers/projectMember.controller.js';

const router = Router();

router.use(authenticate);

router.post(
    '/:projectId/members',
    validate(projectMemberParamsSchema, 'params'),
    validate(addProjectMemberSchema),
    addMember
);

router.get(
    '/:projectId/members',
    validate(projectMemberParamsSchema, 'params'),
    validate(listProjectMembersQuerySchema, 'query'),
    getMembers
);

router.get(
    '/:projectId/members/:memberId',
    validate(projectMemberIdParamsSchema, 'params'),
    getMemberById
);

router.patch(
    '/:projectId/members/:memberId',
    validate(projectMemberIdParamsSchema, 'params'),
    validate(updateProjectMemberSchema),
    updateMember
);

router.delete(
    '/:projectId/members/:memberId',
    validate(projectMemberIdParamsSchema, 'params'),
    removeMember
);

export default router;
