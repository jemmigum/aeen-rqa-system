"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageSectionProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  contentClassName?: string;
};

export default function PageSection({
  title,
  description,
  action,
  children,
  className,
  headerClassName,
  contentClassName,
}: PageSectionProps) {
  return (
    <section className={cn("space-y-4", className)}>
      {(title || description || action) && (
        <div
          className={cn(
            "flex flex-col gap-3 md:flex-row md:items-end md:justify-between",
            headerClassName
          )}
        >
          <div className="min-w-0">
            {title ? (
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {title}
              </h2>
            ) : null}

            {description ? (
              <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
                {description}
              </p>
            ) : null}
          </div>

          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}

      <div className={cn("space-y-4", contentClassName)}>{children}</div>
    </section>
  );
}