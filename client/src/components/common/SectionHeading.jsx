import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../../assets/icons/Icons';

export function SectionHeading({ eyebrow, title, subtitle, actionLabel, actionTo }) {
  return (
    <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold tracking-wider text-[var(--color-primary)] uppercase">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1.5 max-w-xl text-sm text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] transition hover:gap-2"
        >
          <span>{actionLabel}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
