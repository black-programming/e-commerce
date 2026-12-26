import { checkDatabaseConnection } from '../config/db.js';
import { env } from '../config/env.js';

/**
 * Collects server and PostgreSQL health diagnostics.
 */
export async function getHealthStatus() {
  const dbCheck = await checkDatabaseConnection();

  return {
    application: 'ok',
    server: 'running',
    database: dbCheck.connected ? 'connected' : 'disconnected',
    ...(dbCheck.error ? { databaseError: dbCheck.error } : {}),
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  };
}
