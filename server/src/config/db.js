import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.nodeEnv !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Verifies connectivity to PostgreSQL using a lightweight query.
 * @returns {Promise<{ connected: boolean, error?: string }>}
 */
export async function checkDatabaseConnection() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { connected: true };
  } catch (error) {
    const rawMessage = error.message || 'Database connection failed';
    const cleanMessage =
      rawMessage
        .split('\n')
        .map((line) => line.trim())
        .find((line) => line.startsWith("Can't reach") || line.startsWith('Authentication') || line.startsWith('Database')) ||
      'Database connection failed';
    return {
      connected: false,
      error: env.nodeEnv === 'production' ? 'Database unavailable' : cleanMessage,
    };
  }
}

/**
 * Gracefully disconnects Prisma Client.
 */
export async function disconnectDatabase() {
  await prisma.$disconnect();
}
