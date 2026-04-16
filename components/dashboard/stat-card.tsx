import { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

export { default } from "@/components/ui-system/foundation/stats-card";
export function StatCard({
  title,
  value,
  helper,
  badge,
  icon,
}: {
  title: string;
  value: string;
  helper?: string;
  badge?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[rgba(251,173,63,0.12)] text-[var(--brand-primary-strong)]">
          {icon}
        </div>
        {badge ? <Badge>{badge}</Badge> : null}
      </div>

      <div className="space-y-1">
        <p className="text-sm text-[var(--muted-foreground)]">{title}</p>
        <h3 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">
          {value}
        </h3>
        {helper ? (
          <p className="text-sm text-[var(--muted-foreground)]">{helper}</p>
        ) : null}
      </div>
    </div>
  );
}