import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './app.js';
import { env } from './config/env.js';
import { ensureSchema } from './db/ensureSchema.js';
import { setSocketServer } from './utils/socket.js';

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
        const handshakeToken = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
        if (!handshakeToken) return next(new Error('Authentication token missing'));

        const token = handshakeToken.startsWith('Bearer ')
            ? handshakeToken.split(' ')[1]
            : handshakeToken;
        const decoded = jwt.verify(token, env.JWT_SECRET);
        if (!decoded?.userId) {
            return next(new Error('Invalid authentication token'));
        }
        socket.userId = decoded.userId;
        next();
    } catch {
        next(new Error('Invalid or expired token'));
    }
});

io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
});

app.set('io', io);
setSocketServer(io);

const PORT = env.PORT || 3000;

try {
    await ensureSchema();
} catch (error) {
    console.error('Failed to verify/apply database schema on startup:', error.message);
}

server.listen(PORT, () => console.log(`Server running at ${env.BASE_URL} on port ${PORT}`));
