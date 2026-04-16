"use client";

import type { ReactNode } from "react";

import AppSidebar from "@/components/ui-system/shell/app-sidebar";
import { cn } from "@/lib/utils";

type DashboardShellProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

export function DashboardShell({
  children,
  className,
  contentClassName,
}: DashboardShellProps) {
  return (
    <div
      className={cn(
        "min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] text-[var(--foreground)]",
        className
      )}
    >
      <div className="flex min-h-screen w-full">
        <AppSidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <main
            className={cn(
              "flex-1 px-4 py-5 md:px-6 md:py-6 xl:px-8",
              contentClassName
            )}
          >
            <div className="mx-auto w-full max-w-[1600px] space-y-5 md:space-y-6">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default DashboardShell;