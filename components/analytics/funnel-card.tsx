type FunnelItem = {
  label: string;
  value: number;
  width: string;
};

export function FunnelCard({
  title,
  description,
  items,
}: {
  title: string;
  description?: string;
  items: FunnelItem[];
}) {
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
            <div className="mb-2 flex items-center justify-between gap-4 text-sm">
              <span className="font-medium text-[var(--foreground)]">{item.label}</span>
              <span className="text-[var(--muted-foreground)]">{item.value}</span>
            </div>

            <div className="flex justify-center">
              <div
                className="rounded-2xl bg-[linear-gradient(90deg,var(--brand-primary),rgba(37,134,154,0.72))] px-4 py-3 text-center text-sm font-medium text-white shadow-[0_10px_24px_rgba(37,134,154,0.14)]"
                style={{ width: item.width }}
              >
                {item.label}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}