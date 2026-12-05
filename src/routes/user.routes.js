import { Router } from 'express';

import { getUserById, getUsers, updateMe } from '../controllers/user.controller.js';

import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

import { listUsersQuerySchema, updateUserSchema } from '../validators/user.validator.js';

const router = Router();

// List users for member pickers
router.get('/', authenticate, validate(listUsersQuerySchema, 'query'), getUsers);

// Update current user's profile
router.patch(
    '/me',
    authenticate,
    validate(updateUserSchema),
    updateMe
);


router.get('/:id', authenticate, getUserById);

export default router;
