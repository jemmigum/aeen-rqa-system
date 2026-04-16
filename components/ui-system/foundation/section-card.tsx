"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionCardProps = {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  headerClassName?: string;
};

export default function SectionCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  headerClassName,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        "rounded-[28px] border border-slate-200 bg-white shadow-sm",
        className
      )}
    >
      {(title || description || action) && (
        <div
          className={cn(
            "flex flex-col gap-4 border-b border-slate-200 px-5 py-5 md:flex-row md:items-start md:justify-between md:px-6",
            headerClassName
          )}
        >
          <div className="min-w-0">
            {title ? (
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                {title}
              </h2>
            ) : null}

            {description ? (
              <p className="mt-1 text-sm leading-6 text-slate-500">
                {description}
              </p>
            ) : null}
          </div>

          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      )}

      <div className={cn("p-5 md:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}