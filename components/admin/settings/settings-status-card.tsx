export function SettingsStatusCard({
  title,
  value,
  helper,
}: {
  title: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-[20px] border border-[var(--border)] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.05)]">
      <p className="text-[12px] text-[var(--muted-foreground)]">{title}</p>
      <p className="mt-1.5 text-[22px] font-semibold tracking-tight text-[var(--foreground)]">
        {value}
      </p>
      <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
        {helper}
      </p>
    </div>
  );
}