type PerformanceBarProps = {
  label: string;
  value: string;
  percent: number;
  tone?: "default" | "accent" | "warning" | "danger";
};

export function PerformanceBar({
  label,
  value,
  percent,
  tone = "default",
}: PerformanceBarProps) {
  const barClass =
    tone === "accent"
      ? "bg-[linear-gradient(180deg,#ff9d7c_0%,#ff714c_100%)] shadow-[0_12px_24px_rgba(255,113,76,0.26)]"
      : tone === "warning"
        ? "bg-[linear-gradient(180deg,#fde68a_0%,#f59e0b_100%)] shadow-[0_12px_24px_rgba(245,158,11,0.2)]"
        : tone === "danger"
          ? "bg-[linear-gradient(180deg,#fca5a5_0%,#ef4444_100%)] shadow-[0_12px_24px_rgba(239,68,68,0.2)]"
          : "bg-[linear-gradient(180deg,#d7e4e7_0%,#9fb2b8_100%)]";

  return (
    <div className="grid gap-2 text-center">
      <div className="relative mx-auto flex h-44 w-full max-w-[72px] items-end rounded-[22px] bg-[linear-gradient(180deg,#f7f8f8_0%,#eef2f4_100%)] px-3 py-3">
        <div
          className={`w-full rounded-[18px] ${barClass}`}
          style={{ height: `${Math.max(18, Math.min(100, percent))}%` }}
        />
      </div>
      <p className="text-[11px] font-semibold text-[var(--foreground)]">{value}</p>
      <p className="text-[12px] text-[var(--muted-foreground)]">{label}</p>
    </div>
  );
}

export default PerformanceBar;