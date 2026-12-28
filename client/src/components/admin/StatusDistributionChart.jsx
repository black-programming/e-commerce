import { formatStatusLabel } from '../orders/OrderStatusBadge';

export function StatusDistributionChart({ items = [], emptyLabel = 'No records in selected range.' }) {
  if (!items || items.length === 0) {
    return <p className="py-6 text-center text-xs text-[var(--text-muted)]">{emptyLabel}</p>;
  }

  const total = items.reduce((sum, i) => sum + (Number(i.count) || 0), 0) || 1;

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const count = Number(item.count) || 0;
        const pct = Math.round((count / total) * 100);
        return (
          <div key={item.status} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                {formatStatusLabel(item.status)}
              </span>
              <span className="font-mono-num text-[var(--text-primary)]">
                {count} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
                style={{ width: `${Math.max(count > 0 ? 4 : 0, pct)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
