import { cn } from "@/lib/utils";

type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "muted";

const badgeVariants: Record<BadgeVariant, string> = {
  default:
    "bg-[rgba(37,134,154,0.1)] text-[var(--brand-primary-strong)] border border-[rgba(37,134,154,0.18)]",
  success:
    "bg-emerald-50 text-emerald-700 border border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border border-amber-200",
  danger: "bg-red-50 text-red-700 border border-red-200",
  info: "bg-sky-50 text-sky-700 border border-sky-200",
  muted:
    "bg-[var(--muted)] text-[var(--muted-foreground)] border border-[var(--border)]",
};

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full px-2.5 text-[10px] font-semibold leading-none whitespace-nowrap uppercase tracking-[0.06em]",
        badgeVariants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}