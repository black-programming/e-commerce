import app from './app.js';
import { env, validateEnv } from './config/env.js';
import { checkDatabaseConnection, disconnectDatabase } from './config/db.js';

async function startServer() {
  try {
    validateEnv();

    const server = app.listen(env.port, async () => {
      console.log(`Server running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
      console.log(`Health check available at http://localhost:${env.port}/api/health`);

      const dbStatus = await checkDatabaseConnection();
      if (dbStatus.connected) {
        console.log('PostgreSQL connected successfully.');
      } else {
        console.warn(`PostgreSQL connection warning: ${dbStatus.error}`);
      }
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
}

startServer();
