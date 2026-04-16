"use client";

import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

type StatsCardProps = {
  title: string;
  value: string;
  icon?: ReactNode;
  subtitle?: string;
  trendLabel?: string;
  trendValue?: string;
  trendDirection?: "up" | "down" | "neutral";
  className?: string;
  valueClassName?: string;
};

export default function StatsCard({
  title,
  value,
  icon,
  subtitle,
  trendLabel,
  trendValue,
  trendDirection = "neutral",
  className,
  valueClassName,
}: StatsCardProps) {
  const isUp = trendDirection === "up";
  const isDown = trendDirection === "down";

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
        className
      )}
    >
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-slate-900 via-slate-700 to-slate-500 opacity-90" />

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            {title}
          </p>

          <div className="mt-3">
            <p
              className={cn(
                "truncate text-2xl font-bold tracking-tight text-slate-900 md:text-[28px]",
                valueClassName
              )}
            >
              {value}
            </p>

            {subtitle ? (
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            ) : null}
          </div>
        </div>

        {icon ? (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            {icon}
          </div>
        ) : null}
      </div>

      {(trendLabel || trendValue) && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {trendValue ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                isUp && "bg-emerald-50 text-emerald-700",
                isDown && "bg-rose-50 text-rose-700",
                trendDirection === "neutral" && "bg-slate-100 text-slate-600"
              )}
            >
              {isUp ? <ArrowUpRight className="h-3.5 w-3.5" /> : null}
              {isDown ? <ArrowDownRight className="h-3.5 w-3.5" /> : null}
              {trendValue}
            </span>
          ) : null}

          {trendLabel ? (
            <span className="text-xs text-slate-500">{trendLabel}</span>
          ) : null}
        </div>
      )}
    </div>
  );
}