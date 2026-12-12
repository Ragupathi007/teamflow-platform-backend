import http from 'http';
import { Server } from 'socket.io';
import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import jwt from 'jsonwebtoken';
import { createRateLimiter } from './middleware/rateLimit.middleware.js';
import { env } from './config/env.js';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.js';
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import workspaceRoutes from './routes/workspace.routes.js';
import workspaceMemberRoutes from './routes/workspaceMember.routes.js';
import { projectRouter, projectIssueRouter } from './routes/project.routes.js';
import projectMemberRoutes from './routes/projectMember.routes.js';
import { issueRouter } from './routes/issue.routes.js';
import commentRouter from './routes/comment.routes.js';
import notificationRouter from './routes/notification.routes.js';
import { globalErrorHandler } from './utils/AppError.js';

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((v) => v.trim()).filter(Boolean),
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

const apiLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 300 });
app.use('/api', apiLimiter);

app.get('/api-docs.json', (req, res) => {
    res.json(swaggerSpec);
});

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

app.use('/api/v1/auth', apiLimiter, authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/workspaces', workspaceRoutes);
app.use('/api/v1/workspaces', workspaceMemberRoutes);
app.use('/api/v1/projects', projectRouter);
app.use('/api/v1/projects', projectIssueRouter);
app.use('/api/v1/projects', projectMemberRoutes);
app.use('/api/v1/issues', issueRouter);
app.use('/api/v1', commentRouter);
app.use('/api/v1/notifications', notificationRouter);

app.use(globalErrorHandler);

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((v) => v.trim()).filter(Boolean),
        methods: ['GET', 'POST'],
        credentials: true
    }
});

io.use((socket, next) => {
    try {
        const handshakeToken = socket.handshake.auth.token || socket.handshake.headers.authorization;
        if (!handshakeToken) return next(new Error('Authentication token missing'));

        let token = handshakeToken.startsWith('Bearer ') ? handshakeToken.split(' ')[1] : handshakeToken;
        const decoded = jwt.verify(token, env.JWT_SECRET);
        socket.userId = decoded.userId;
        next();
    } catch (err) {
        next(new Error('Invalid or expired token'));
    }
});

io.on('connection', (socket) => {
    console.log('Socket.IO user connected:', socket.userId);

    socket.join(`user:${socket.userId}`);

    socket.on('disconnect', () => {
        console.log('Socket.IO user disconnected:', socket.userId);
    });
});

app.set('io', io);

const PORT = env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running at ${env.BASE_URL} on port ${PORT}`));
