import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { getDashboardSummary } from '../controllers/dashboard.controller.js';

const dashboardRouter = Router();

dashboardRouter.use(authenticate);
dashboardRouter.get('/summary', getDashboardSummary);

export default dashboardRouter;
