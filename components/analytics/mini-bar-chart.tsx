type MiniBarChartItem = {
  label: string;
  value: number;
};

export function MiniBarChart({
  title,
  description,
  items,
}: {
  title: string;
  description?: string;
  items: MiniBarChartItem[];
}) {
  const maxValue = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="rounded-[28px] border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-soft)]">
      <div className="mb-5">
        <h3 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h3>
        {description ? (
          <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
            {description}
          </p>
        ) : null}
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.label}>
            <div className="mb-2 flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[var(--foreground)]">
                {item.label}
              </span>
              <span className="text-sm text-[var(--muted-foreground)]">
                {item.value}
              </span>
            </div>

            <div className="h-3 rounded-full bg-[var(--muted)]">
              <div
                className="h-3 rounded-full bg-[var(--brand-primary)]"
                style={{ width: `${(item.value / maxValue) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}