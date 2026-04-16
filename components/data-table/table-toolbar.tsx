"use client";

import { ReactNode } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function TableToolbar({
  title,
  description,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Cari data...",
  primaryAction,
  secondaryAction,
  children,
}: {
  title: string;
  description?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  primaryAction?: ReactNode;
  secondaryAction?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-[26px] border border-[var(--border)] bg-white p-4.5 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-[18px] font-semibold tracking-tight leading-7 text-[var(--foreground)]">
            {title}
          </h2>
          {description ? (
            <p className="mt-1.5 max-w-3xl text-[14px] leading-6 text-[var(--muted-foreground)]">
              {description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2.5">
          {secondaryAction}
          {primaryAction}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-11"
            placeholder={searchPlaceholder}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" className="min-w-[96px] whitespace-nowrap">
            <SlidersHorizontal className="h-4 w-4" />
            Filter
          </Button>
        </div>
      </div>

      {children ? <div className="mt-4 space-y-4">{children}</div> : null}
    </div>
  );
}