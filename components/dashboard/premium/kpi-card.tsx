import { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function KpiCard({
  title,
  value,
  helper,
  icon,
  badge,
  tone = "default",
}: {
  title: string;
  value: string;
  helper?: string;
  icon?: ReactNode;
  badge?: string;
  tone?: "default" | "warning" | "danger" | "success";
}) {
  const toneMap = {
    default: {
      cardClass:
        "bg-gradient-to-br from-[rgba(37,134,154,0.08)] via-white to-white",
      iconClass:
        "bg-[rgba(37,134,154,0.1)] text-[var(--brand-primary-strong)]",
      accentClass: "bg-[var(--brand-primary-strong)]",
    },
    success: {
      cardClass: "bg-gradient-to-br from-emerald-50 via-white to-white",
      iconClass: "bg-emerald-50 text-emerald-700",
      accentClass: "bg-emerald-600",
    },
    warning: {
      cardClass: "bg-gradient-to-br from-amber-50 via-white to-white",
      iconClass: "bg-amber-50 text-amber-700",
      accentClass: "bg-amber-500",
    },
    danger: {
      cardClass: "bg-gradient-to-br from-red-50 via-white to-white",
      iconClass: "bg-red-50 text-red-700",
      accentClass: "bg-red-500",
    },
  } as const;

  const toneStyle = toneMap[tone];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] border border-[var(--border)] p-4 shadow-[0_14px_32px_rgba(15,23,42,0.05)]",
        toneStyle.cardClass,
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-[16px]",
            toneStyle.iconClass,
          )}
        >
          {icon}
        </div>

        {badge ? (
          <Badge className="rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em]">
            {badge}
          </Badge>
        ) : null}
      </div>

      <div>
        <p className="text-[13px] text-[var(--muted-foreground)]">{title}</p>
        <h3 className="mt-1.5 text-[30px] font-semibold leading-none tracking-tight text-[var(--foreground)]">
          {value}
        </h3>

        {helper ? (
          <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
            {helper}
          </p>
        ) : null}
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
        <div className={cn("h-full rounded-full", toneStyle.accentClass)} />
      </div>
    </div>
  );
}