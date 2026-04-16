export type StepperItem = {
  title: string;
  description?: string;
  isActive?: boolean;
  isDone?: boolean;
};

export function FormStepper({ items }: { items: StepperItem[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map((item, index) => (
        <div
          key={`${item.title}-${index}`}
          className={`rounded-[24px] border p-4 ${
            item.isActive
              ? "border-[rgba(37,134,154,0.24)] bg-[var(--brand-primary-soft)]"
              : item.isDone
              ? "border-emerald-200 bg-emerald-50"
              : "border-[var(--border)] bg-white"
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
            Step {index + 1}
          </p>
          <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">
            {item.title}
          </p>
          {item.description ? (
            <p className="mt-2 text-xs leading-5 text-[var(--muted-foreground)]">
              {item.description}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}