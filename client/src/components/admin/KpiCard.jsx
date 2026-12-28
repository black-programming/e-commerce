export function KpiCard({ label, value, change = null, subtext = '' }) {
  const hasChange = typeof change === 'number' && Number.isFinite(change);
  const isPositive = hasChange && change >= 0;

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--color-primary)]/40">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[var(--text-muted)]">{label}</p>
        {hasChange && (
          <span
            className={`rounded-full px-2 py-0.5 font-mono-num text-[11px] font-semibold ${
              isPositive
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
            }`}
          >
            {isPositive ? '+' : ''}
            {change}%
          </span>
        )}
      </div>
      <p className="font-mono-num mt-2 text-xl font-bold text-[var(--text-primary)]">{value}</p>
      {subtext && <p className="mt-1 text-[11px] text-[var(--text-muted)]">{subtext}</p>}
    </div>
  );
}
