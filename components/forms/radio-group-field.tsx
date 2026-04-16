"use client";

type RadioOption = {
  label: string;
  value: string;
  description?: string;
};

export function RadioGroupField({
  label,
  value,
  onChange,
  options,
  helper,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
  helper?: string;
}) {
  return (
    <div>
      <label className="mb-3 block text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>

      <div className="space-y-3">
        {options.map((option) => {
          const checked = value === option.value;

          return (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] bg-white p-4 transition-all hover:bg-[var(--muted-2)]"
            >
              <input
                type="radio"
                name={label}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="mt-1 h-4 w-4 border-[var(--border)] accent-[var(--brand-primary)]"
              />

              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {option.label}
                </p>
                {option.description ? (
                  <p className="mt-1 text-xs leading-5 text-[var(--muted-foreground)]">
                    {option.description}
                  </p>
                ) : null}
              </div>
            </label>
          );
        })}
      </div>

      {helper ? (
        <p className="mt-2 text-xs leading-5 text-[var(--muted-foreground)]">
          {helper}
        </p>
      ) : null}
    </div>
  );
}