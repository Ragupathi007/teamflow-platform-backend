import { AppError } from '../utils/AppError.js';

const buckets = new Map();

const getClientIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.length > 0) {
        return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
};

export const createRateLimiter = ({
    windowMs = 60_000,
    max = 60,
    message = 'Too many requests, please try again later.'
} = {}) => {
    return (req, res, next) => {
        const now = Date.now();
        const key = `${getClientIp(req)}:${req.baseUrl || ''}:${req.path}`;
        const entry = buckets.get(key);

        if (!entry || entry.resetAt <= now) {
            buckets.set(key, { count: 1, resetAt: now + windowMs });
            return next();
        }

        entry.count += 1;
        if (entry.count > max) {
            res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
            return next(new AppError(message, 429));
        }

        return next();
    };
};

// Basic periodic cleanup to avoid unbounded memory growth.
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(key);
    }
}, 5 * 60_000).unref?.();
