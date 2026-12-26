import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '../../assets/icons/Icons';

export function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[var(--text-muted)]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.label} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRightIcon className="h-3.5 w-3.5" />}
              {isLast || !item.to ? (
                <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
              ) : (
                <Link
                  to={item.to}
                  className="transition hover:text-[var(--color-primary)]"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
