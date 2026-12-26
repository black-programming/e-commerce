export function LoadingSpinner({ size = 'md', label = 'Loading...' }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-2',
    lg: 'h-10 w-10 border-[3px]',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2 py-6" role="status">
      <div
        className={`animate-spin rounded-full border-[var(--border-strong)] border-t-[var(--color-primary)] ${sizes[size] || sizes.md}`}
      />
      {label && <span className="text-xs text-[var(--text-muted)]">{label}</span>}
    </div>
  );
}
