import { SetupCard } from '../components/common/SetupCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { useHealthCheck } from '../hooks/useHealthCheck';

export function SetupPage() {
  const { health, error, loading, refresh } = useHealthCheck();
  const payload = health?.data;

  const serverOnline = payload?.server === 'running';
  const dbConnected = payload?.database === 'connected';

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Platform Foundation Ready
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Temporary Phase 2 verification view confirming frontend, Express API, and PostgreSQL
            connectivity.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex min-w-32 items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          {loading ? 'Checking...' : 'Re-check Health'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <span className="font-semibold">Connection notice: </span>
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <SetupCard
          title="Service Connectivity"
          description="Live status from GET /api/health via Axios."
        >
          {loading && !payload ? (
            <div className="space-y-3" aria-busy="true">
              <div className="h-6 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : (
            <dl className="space-y-4 text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <dt className="text-slate-600 dark:text-slate-400">Frontend App</dt>
                <dd>
                  <StatusBadge status="ok" label="Running (Vite + React)" />
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <dt className="text-slate-600 dark:text-slate-400">Backend API</dt>
                <dd>
                  <StatusBadge
                    status={serverOnline ? 'ok' : 'error'}
                    label={serverOnline ? 'Connected (Express)' : 'Unreachable'}
                  />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600 dark:text-slate-400">PostgreSQL + Prisma</dt>
                <dd>
                  <StatusBadge
                    status={dbConnected ? 'ok' : serverOnline ? 'warning' : 'error'}
                    label={dbConnected ? 'Connected (ecommerce_db)' : 'Disconnected'}
                  />
                </dd>
              </div>
            </dl>
          )}
        </SetupCard>

        <SetupCard
          title="Environment Diagnostics"
          description="Runtime metadata returned by the backend."
        >
          {loading && !payload ? (
            <div className="space-y-3" aria-busy="true">
              <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-5 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : payload ? (
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Application</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  {payload.application}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Environment</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  {payload.environment}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">API Base URL</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  {import.meta.env.VITE_API_BASE_URL || '/api'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Timestamp</dt>
                <dd className="font-mono text-xs text-slate-700 dark:text-slate-300">
                  {payload.timestamp}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Start the backend server on port 5000 to inspect environment diagnostics.
            </p>
          )}
        </SetupCard>
      </div>
    </div>
  );
}
