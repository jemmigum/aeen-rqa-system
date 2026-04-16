import { ReactNode } from "react";
import { cn } from "@/lib/utils";
export { default } from "@/components/ui-system/foundation/section-card";

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-[var(--border)] bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)]",
        className
      )}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm text-[var(--muted-foreground)]">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>

      {children}
    </section>
  );
}