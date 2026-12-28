import { CheckIcon } from '../../assets/icons/Icons';
import { OrderStatusBadge } from './OrderStatusBadge';

export function OrderTrackingTimeline({ tracking }) {
  if (!tracking) return null;

  const isSpecialState =
    tracking.status === 'CANCELLED' ||
    tracking.status === 'RETURN_REQUESTED' ||
    tracking.status === 'RETURNED';

  return (
    <div className="space-y-4">
      {isSpecialState && (
        <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-subtle)] px-4 py-3 text-sm">
          <span className="font-medium text-[var(--text-primary)]">
            Current Order Status:
          </span>
          <OrderStatusBadge status={tracking.status} />
        </div>
      )}

      <ol className="relative space-y-4 border-l border-[var(--border-strong)] pl-6">
        {(tracking.timeline || []).map((stage) => (
          <li key={stage.status} className="relative">
            <span
              className={`absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                stage.completed
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
              }`}
            >
              {stage.completed && <CheckIcon className="h-3 w-3" />}
            </span>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={`text-sm font-semibold ${
                  stage.isCurrent
                    ? 'text-[var(--color-primary)]'
                    : stage.completed
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                }`}
              >
                {stage.label}
              </p>
              {stage.timestamp && (
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  {new Date(stage.timestamp).toLocaleString()}
                </span>
              )}
            </div>
            {stage.note && (
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{stage.note}</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
