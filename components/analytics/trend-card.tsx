import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function TrendCard({
  title,
  value,
  change,
  helper,
  direction = "up",
}: {
  title: string;
  value: string;
  change: string;
  helper?: string;
  direction?: "up" | "down";
}) {
  const isUp = direction === "up";

  return (
    <div className="rounded-[24px] border border-[var(--border)] bg-white p-5 shadow-[0_14px_32px_rgba(15,23,42,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-[var(--muted-foreground)]">{title}</p>

        <div
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
            isUp
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-600",
          )}
        >
          {isUp ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          )}
          {change}
        </div>
      </div>

      <h3 className="mt-3 text-[30px] font-semibold tracking-tight text-[var(--foreground)]">
        {value}
      </h3>

      {helper ? (
        <p className="mt-3 text-sm leading-6 text-[var(--muted-foreground)]">
          {helper}
        </p>
      ) : null}

      <div className="mt-4 h-1.5 w-full rounded-full bg-[var(--muted)]">
        <div
          className={cn(
            "h-1.5 rounded-full",
            isUp ? "bg-emerald-500" : "bg-red-500",
          )}
          style={{ width: isUp ? "72%" : "38%" }}
        />
      </div>
    </div>
  );
}