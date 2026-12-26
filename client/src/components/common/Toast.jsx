import { CheckIcon } from '../../assets/icons/Icons';
import { useStore } from '../../context/StoreContext';

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-5 z-50 flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] shadow-[var(--shadow-md)]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
        <CheckIcon className="h-3.5 w-3.5" />
      </span>
      <span>{toast.message}</span>
    </div>
  );
}
