import api from './api';

/**
 * Fetches backend & PostgreSQL health diagnostics from GET /api/health.
 */
export async function fetchHealthStatus() {
  const response = await api.get('/health');
  return response.data;
}
