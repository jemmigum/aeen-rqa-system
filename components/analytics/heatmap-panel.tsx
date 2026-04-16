type HeatmapCell = {
  label: string;
  level: 0 | 1 | 2 | 3 | 4;
};

export function HeatmapPanel({
  title,
  description,
  cells,
}: {
  title: string;
  description?: string;
  cells: HeatmapCell[];
}) {
  const levelClass = (level: HeatmapCell["level"]) => {
    if (level === 0) return "bg-[var(--muted)]";
    if (level === 1) return "bg-[rgba(37,134,154,0.16)]";
    if (level === 2) return "bg-[rgba(37,134,154,0.28)]";
    if (level === 3) return "bg-[rgba(37,134,154,0.45)]";
    return "bg-[var(--brand-primary)]";
  };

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

      <div className="grid grid-cols-7 gap-2 sm:grid-cols-10 lg:grid-cols-14">
        {cells.map((cell) => (
          <div
            key={cell.label}
            className={`group flex aspect-square items-center justify-center rounded-xl text-[10px] font-medium text-[var(--foreground)] transition-all hover:scale-[1.04] ${levelClass(cell.level)}`}
            title={cell.label}
          >
            <span className="opacity-80">{cell.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
        <span>Lemah</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`h-3 w-6 rounded-full ${levelClass(level as HeatmapCell["level"])}`}
          />
        ))}
        <span>Kuat</span>
      </div>
    </div>
  );
}