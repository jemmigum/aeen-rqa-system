import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-[28px] border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-soft)]",
        className
      )}
    >
      <div className="mb-5">
        <h3 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
            {description}
          </p>
        ) : null}
      </div>

      {children}
    </section>
  );
}