"use client";

type CheckboxOption = {
  label: string;
  value: string;
  description?: string;
};

export function CheckboxGroupField({
  label,
  values,
  onChange,
  options,
  helper,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  options: CheckboxOption[];
  helper?: string;
}) {
  const toggleValue = (value: string) => {
    if (values.includes(value)) {
      onChange(values.filter((item) => item !== value));
      return;
    }
    onChange([...values, value]);
  };

  return (
    <div>
      <label className="mb-3 block text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>

      <div className="space-y-3">
        {options.map((option) => {
          const checked = values.includes(option.value);

          return (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] bg-white p-4 transition-all hover:bg-[var(--muted-2)]"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleValue(option.value)}
                className="mt-1 h-4 w-4 rounded border-[var(--border)] accent-[var(--brand-primary)]"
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