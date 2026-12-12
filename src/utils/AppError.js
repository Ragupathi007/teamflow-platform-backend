export class AppError extends Error {
    constructor(message, statusCode = 500, options = {}) {
        super(message);
        this.name = 'AppError';
        this.statusCode = statusCode;
        this.code = options.code;
        this.details = options.details;
        this.isOperational = options.isOperational ?? true;
        Error.captureStackTrace?.(this, this.constructor);
    }
}

const normalizeStatusCode = (err) => {
    const statusCode = err?.statusCode;
    if (Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599) {
        return statusCode;
    }
    return 500;
};

export const globalErrorHandler = (err, req, res, next) => {
    console.error(err);

    let statusCode = normalizeStatusCode(err);
    let message = err?.message || 'Internal server error';

    // PostgreSQL duplicate value error
    if (err?.code === '23505') {
        statusCode = 409;
        message = 'This record already exists';
    }

    // Avoid leaking internal/unexpected errors in production
    const isOperational = err instanceof AppError ? err.isOperational : statusCode < 500;
    if (statusCode >= 500 && !isOperational && process.env.NODE_ENV === 'production') {
        message = 'Internal server error';
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
};
