
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './config/swagger.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import workspaceRoutes from './routes/workspace.routes.js';
import workspaceMemberRoutes from './routes/workspaceMember.routes.js';
import {
    workspaceProjectRouter,
    projectRouter
} from './routes/project.routes.js';
import projectMemberRoutes from './routes/projectMember.routes.js';
import { projectIssueRouter, issueRouter } from './routes/issue.routes.js';
import commentRouter from './routes/comment.routes.js';
import notificationRouter from './routes/notification.routes.js';
import dashboardRouter from './routes/dashboard.routes.js';
import activityRouter from './routes/activity.routes.js';
import { globalErrorHandler } from './utils/AppError.js';
import { createRateLimiter } from './middleware/rateLimit.middleware.js';
import { env } from './config/env.js';
import { pool } from './config/database.js';

const app = express();

app.use(helmet());
app.use(cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((v) => v.trim()).filter(Boolean),
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300 });
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30, message: 'Too many authentication attempts, please try again later.' });
app.use('/api', apiLimiter);

// OpenAPI JSON document
app.get('/api-docs.json', (req, res) => {
    res.json(swaggerSpec);
});

// Swagger UI. The custom CSP allows the inline scripts/styles used by Swagger UI.
app.use(
    '/api-docs',
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", 'data:'],
                fontSrc: ["'self'", 'data:']
            }
        }
    }),
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
        swaggerOptions: {
            persistAuthorization: true
        }
    })
);

// Health check endpoint
app.get('/api/v1/health', async (req, res, next) => {
    try {
        await pool.query('SELECT 1');
        return res.status(200).json({ success: true, status: 'ok' });
    } catch (error) {
        return next(error);
    }
});

// API routes
app.use('/api/v1/auth', authLimiter, authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/workspaces', workspaceRoutes);
app.use('/api/v1/workspaces', workspaceMemberRoutes);
app.use('/api/v1/workspaces', workspaceProjectRouter);
app.use('/api/v1/projects', projectRouter);
app.use('/api/v1/projects', projectMemberRoutes);
app.use('/api/v1/projects', projectIssueRouter);
app.use('/api/v1/issues', issueRouter);
app.use('/api/v1', commentRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/dashboard', dashboardRouter);
app.use('/api/v1/activity', activityRouter);

// Error handler must be registered after all routes
app.use(globalErrorHandler);

export default app;
