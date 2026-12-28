import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { requestLogger } from './middleware/requestLogger.js';
import apiRoutes from './routes/index.js';
import webhookRoutes from './routes/webhook.routes.js';

const app = express();

if (env.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// CORS configuration with credentials for HttpOnly refresh cookies
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  })
);

// Cookie parser & request logging
app.use(cookieParser());
app.use(requestLogger);

// Raw-body webhook routes MUST be mounted before express.json()
app.use('/api/webhooks', webhookRoutes);

// JSON & form body parsers for standard API routes
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// API rate limiting
app.use('/api', apiRateLimiter);

// API routes
app.use('/api', apiRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
