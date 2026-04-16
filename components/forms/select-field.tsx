"use client";

type SelectOption = {
  label: string;
  value: string;
};

export function SelectField({
  label,
  value,
  onChange,
  options,
  helper,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  helper?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-[var(--foreground)] outline-none transition-all focus:border-[rgba(37,134,154,0.45)] focus:ring-4 focus:ring-[rgba(37,134,154,0.12)]"
      >
        {options.map((option) => (
          <option key={`${label}-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {helper ? (
        <p className="mt-2 text-xs leading-5 text-[var(--muted-foreground)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}