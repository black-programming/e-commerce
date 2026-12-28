import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Handles unmatched routes by forwarding a 404 ApiError.
 */
export function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error-handling middleware.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  const errors = Array.isArray(err.errors) ? err.errors : [];

  // Map Prisma errors cleanly without leaking internal schema details
  if (err.code === 'P2002') {
    statusCode = 409;
    message = 'A record with this value already exists.';
  } else if (err.code === 'P2003') {
    statusCode = 409;
    message = 'Operation violates a relational reference constraint.';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    message = 'Requested resource was not found.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request body.';
  }

  if (env.nodeEnv === 'development' || statusCode >= 500) {
    console.error(`[Error] ${statusCode} - ${message}`);
  }

  // Never leak internal details for unexpected 500 errors in production
  if (env.nodeEnv === 'production' && statusCode >= 500) {
    message = 'Internal Server Error';
  }

  const responseBody = {
    success: false,
    message,
    errors,
    timestamp: new Date().toISOString(),
  };

  if (env.nodeEnv === 'development' && statusCode >= 500 && err.stack) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
}
