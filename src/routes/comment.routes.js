import { Router } from 'express';

import {
    createComment,
    deleteComment,
    getComments,
    updateComment
} from '../controllers/comment.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
    commentIdParamsSchema,
    commentIssueIdParamsSchema,
    createCommentSchema,
    listCommentsQuerySchema,
    updateCommentSchema
} from '../validators/comment.validator.js';

const commentRouter = Router();

commentRouter.use(authenticate);

// Comments are nested under issues
commentRouter.post(
    '/issues/:issueId/comments',
    validate(commentIssueIdParamsSchema, 'params'),
    validate(createCommentSchema),
    createComment
);

commentRouter.get(
    '/issues/:issueId/comments',
    validate(commentIssueIdParamsSchema, 'params'),
    validate(listCommentsQuerySchema, 'query'),
    getComments
);

// Single comment operations
commentRouter.patch(
    '/comments/:commentId',
    validate(commentIdParamsSchema, 'params'),
    validate(updateCommentSchema),
    updateComment
);

commentRouter.delete(
    '/comments/:commentId',
    validate(commentIdParamsSchema, 'params'),
    deleteComment
);

export default commentRouter;
