import { TrashIcon } from '../../assets/icons/Icons';
import { Badge } from '../ui/Badge';

export function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  isSelected = false,
  onSelect,
}) {
  const selectable = typeof onSelect === 'function';

  return (
    <article
      onClick={selectable ? () => onSelect(address.id) : undefined}
      className={`flex h-full flex-col justify-between rounded-[var(--radius-lg)] border p-5 transition ${
        selectable ? 'cursor-pointer' : ''
      } ${
        isSelected
          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30'
          : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="primary">{address.addressType || 'HOME'}</Badge>
            {address.label && (
              <span className="text-xs font-medium text-[var(--text-muted)]">{address.label}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {address.isDefault && <Badge variant="success">Default</Badge>}
            {selectable && (
              <input
                type="radio"
                checked={isSelected}
                onChange={() => onSelect(address.id)}
                aria-label={`Select address for ${address.fullName}`}
                className="h-4 w-4 accent-[var(--color-primary)] cursor-pointer"
              />
            )}
          </div>
        </div>

        <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
          {address.fullName}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {address.addressLine1}
          {address.addressLine2 ? `, ${address.addressLine2}` : ''}
          {address.landmark ? ` (Near ${address.landmark})` : ''}
          <br />
          {address.city}, {address.state} – {address.postalCode}, {address.country}
        </p>
        <p className="font-mono-num mt-1.5 text-xs text-[var(--text-muted)]">
          {address.phone}
          {address.alternatePhoneNumber ? ` • Alt: ${address.alternatePhoneNumber}` : ''}
        </p>
      </div>

      <div
        className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          {onSetDefault && !address.isDefault && (
            <button
              type="button"
              onClick={() => onSetDefault(address.id)}
              className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Set Default
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(address)}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Edit
            </button>
          )}
        </div>

        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(address)}
            aria-label={`Delete address for ${address.fullName}`}
            className="rounded p-1 text-[var(--text-muted)] transition hover:text-[var(--color-danger)] cursor-pointer"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
