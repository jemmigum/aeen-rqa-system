import { cn } from "@/lib/utils";

type ProgressTone = "default" | "success" | "warning" | "danger";

const toneClasses: Record<ProgressTone, string> = {
  default: "bg-[var(--brand-primary)]",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

export function ProgressRow({
  label,
  width,
  rightText,
  tone = "default",
  className,
}: {
  label: string;
  width: string;
  rightText?: string;
  tone?: ProgressTone;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] font-medium text-[var(--foreground)]">{label}</p>
        {rightText ? (
          <p className="text-[12px] font-medium text-[var(--muted-foreground)]">
            {rightText}
          </p>
        ) : null}
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-[var(--muted)]">
        <div
          className={cn("h-full rounded-full transition-all", toneClasses[tone])}
          style={{ width }}
        />
      </div>
    </div>
  );
}