import { getHealthStatus } from '../services/health.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

/**
 * GET /api/health
 */
export async function checkHealth(req, res, next) {
  try {
    const health = await getHealthStatus();
    const isHealthy = health.database === 'connected';
    const statusCode = isHealthy ? 200 : 503;

    res
      .status(statusCode)
      .json(
        new ApiResponse(
          statusCode,
          health,
          isHealthy ? 'Service and database are healthy' : 'Service running, database unavailable'
        )
      );
  } catch (error) {
    next(error);
  }
}
