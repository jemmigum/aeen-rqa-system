"use client";

import { cn } from "@/lib/utils";

export type SegmentedTabItem = {
  label: string;
  value: string;
  count?: number;
};

export function SegmentedTabs({
  items,
  value,
  onChange,
  className,
}: {
  items: SegmentedTabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex flex-wrap gap-2 rounded-[22px] border border-[var(--border)] bg-[var(--muted-2)] p-2",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;

        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-[16px] px-4 text-[14px] font-medium transition-all",
              active
                ? "bg-white text-[var(--brand-primary-strong)] shadow-[0_10px_22px_rgba(15,23,42,0.08)]"
                : "bg-transparent text-[var(--muted-foreground)] hover:bg-white/70 hover:text-[var(--foreground)]"
            )}
          >
            <span className="whitespace-nowrap">{item.label}</span>

            {typeof item.count === "number" ? (
              <span
                className={cn(
                  "inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
                  active
                    ? "bg-[rgba(37,134,154,0.10)] text-[var(--brand-primary-strong)]"
                    : "bg-white text-[var(--muted-foreground)]"
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}