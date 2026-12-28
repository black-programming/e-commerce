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
// Supports comma-separated CLIENT_URL values and exact Vercel deployment aliases
const allowedOrigins = new Set(
  [
    ...String(env.clientUrl || '')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    'https://e-commerce-five-zeta-59.vercel.app',
    'https://e-commerce-black-queen.vercel.app',
  ]
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (curl, health checks, webhooks)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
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
