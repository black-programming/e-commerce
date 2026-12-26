import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/healthService';

/**
 * Queries GET /api/health and exposes loading, data, and error states.
 */
export function useHealthCheck() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchHealthStatus();
      setHealth(result);
    } catch (err) {
      // Backend returns 503 with structured health payload when DB is offline
      if (err.data?.data) {
        setHealth(err.data);
      } else {
        setHealth(null);
      }
      setError(err.message || 'Health check failed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return { health, error, loading, refresh: checkHealth };
}
