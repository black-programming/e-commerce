export function Checkbox({ label, id, checked, onChange, className = '', ...props }) {
  const checkboxId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <label
      htmlFor={checkboxId}
      className={`inline-flex cursor-pointer items-center gap-2.5 text-sm text-[var(--text-secondary)] select-none hover:text-[var(--text-primary)] ${className}`}
    >
      <input
        id={checkboxId}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--color-primary)] cursor-pointer"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}
