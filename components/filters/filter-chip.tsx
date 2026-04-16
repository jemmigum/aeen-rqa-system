import { cn } from "@/lib/utils";

export function FilterChip({
  label,
  active = false,
  count,
  onClick,
  className,
}: {
  label: string;
  active?: boolean;
  count?: number;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[14px] font-medium transition-all",
        active
          ? "border-[rgba(37,134,154,0.22)] bg-[rgba(37,134,154,0.1)] text-[var(--brand-primary-strong)]"
          : "border-[var(--border)] bg-white text-[var(--foreground)] hover:bg-[var(--muted)]",
        className
      )}
    >
      <span className="whitespace-nowrap">{label}</span>
      {typeof count === "number" ? (
        <span
          className={cn(
            "inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
            active
              ? "bg-[var(--brand-primary)] text-white"
              : "bg-[var(--muted)] text-[var(--muted-foreground)]"
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}