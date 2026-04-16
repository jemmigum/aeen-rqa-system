export function DonutProgressCard({
  title,
  description,
  percentage,
  centerLabel,
}: {
  title: string;
  description?: string;
  percentage: number;
  centerLabel: string;
}) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const angle = clamped * 3.6;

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

      <div className="flex flex-col items-center gap-4">
        <div
          className="relative flex h-36 w-36 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(var(--brand-primary) 0deg ${angle}deg, var(--muted) ${angle}deg 360deg)`,
          }}
        >
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white shadow-[inset_0_0_0_1px_var(--border)]">
            <span className="text-2xl font-semibold text-[var(--foreground)]">
              {clamped}%
            </span>
            <span className="mt-1 text-xs text-[var(--muted-foreground)]">
              {centerLabel}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}