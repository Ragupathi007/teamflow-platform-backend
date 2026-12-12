import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { listActivity } from '../controllers/activity.controller.js';
import { listActivityQuerySchema } from '../validators/activity.validator.js';

const activityRouter = Router();

activityRouter.use(authenticate);
activityRouter.get('/', validate(listActivityQuerySchema, 'query'), listActivity);

export default activityRouter;
