"use client";

import { Clock3, FileCheck2, Star, UserCheck2 } from "lucide-react";
import dynamic from "next/dynamic";

import type { GuruKpiItem } from "@/types/guru-dashboard";
import { cn } from "@/lib/utils";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

type GuruKpiGridProps = {
  items: GuruKpiItem[];
};

const iconMap = [UserCheck2, Clock3, FileCheck2, Star];

const toneMap: Record<
  NonNullable<GuruKpiItem["tone"]>,
  {
    chartColor: string;
    softClass: string;
    textClass: string;
    iconSoftClass: string;
  }
> = {
  default: {
    chartColor: "#fbad3f",
    softClass: "from-[rgba(251,173,63,0.1)] to-white",
    textClass: "text-[var(--foreground)]",
    iconSoftClass: "bg-[rgba(251,173,63,0.12)] text-[var(--brand-primary-strong)]",
  },
  success: {
    chartColor: "#22c55e",
    softClass: "from-emerald-50 to-white",
    textClass: "text-emerald-700",
    iconSoftClass: "bg-emerald-50 text-emerald-700",
  },
  warning: {
    chartColor: "#f59e0b",
    softClass: "from-amber-50 to-white",
    textClass: "text-amber-700",
    iconSoftClass: "bg-amber-50 text-amber-700",
  },
  danger: {
    chartColor: "#ef4444",
    softClass: "from-red-50 to-white",
    textClass: "text-red-700",
    iconSoftClass: "bg-red-50 text-red-700",
  },
  info: {
    chartColor: "#0ea5e9",
    softClass: "from-sky-50 to-white",
    textClass: "text-sky-700",
    iconSoftClass: "bg-sky-50 text-sky-700",
  },
  primary: {
    chartColor: "#25869a",
    softClass: "from-[rgba(37,134,154,0.12)] to-white",
    textClass: "text-[var(--brand-primary-strong)]",
    iconSoftClass: "bg-[rgba(37,134,154,0.1)] text-[var(--brand-primary-strong)]",
  },
};

export function GuruKpiGrid({ items }: GuruKpiGridProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[20px] font-semibold tracking-tight text-[var(--foreground)]">
          KPI personal guru
        </h2>
        <p className="text-[14px] leading-6 text-[var(--muted-foreground)]">
          Fokus ke disiplin dan kualitas layanan: kehadiran, keterlambatan, ketepatan laporan, dan rating siswa.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const Icon = iconMap[index] ?? UserCheck2;
          const tone = toneMap[item.tone ?? "default"];
          const series = item.sparkline ?? [72, 68, 74, 80, 76, 82, 88, 90];

          const options: any = {
            chart: {
              toolbar: { show: false },
              zoom: { enabled: false },
              sparkline: { enabled: true },
            },
            dataLabels: { enabled: false },
            stroke: {
              curve: "smooth",
              width: 2,
            },
            colors: [tone.chartColor],
            grid: { show: false },
            yaxis: { show: false },
            xaxis: { show: false },
            fill: {
              type: "solid",
              opacity: [0.12],
            },
            tooltip: {
              theme: "light",
            },
          };

          return (
            <article
              key={item.id}
              className={cn(
                "overflow-hidden rounded-[24px] border border-[var(--border)] bg-gradient-to-br p-4 shadow-[var(--shadow-soft)]",
                tone.softClass
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className={cn("flex h-11 w-11 items-center justify-center rounded-[16px]", tone.iconSoftClass)}>
                  <Icon className="h-5 w-5" />
                </div>

                {item.delta ? (
                  <div className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--muted-foreground)] shadow-sm">
                    {item.delta}
                  </div>
                ) : null}
              </div>

              <div className="mt-5">
                <p className="text-[13px] text-[var(--muted-foreground)]">{item.title}</p>
                <h3 className="mt-1.5 text-[30px] font-semibold tracking-tight leading-none text-[var(--foreground)]">
                  {item.value}
                </h3>
                {item.helper ? (
                  <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                    {item.helper}
                  </p>
                ) : null}
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div className="flex-1">
                  <div className="h-2 overflow-hidden rounded-full bg-white/80">
                    <div
                      className="h-2 rounded-full bg-[var(--brand-primary-strong)]"
                      style={{ width: `${Math.max(4, Math.min(item.progress, 100))}%` }}
                    />
                  </div>
                  <div className="mt-2 text-[11px] font-medium text-[var(--muted-foreground)]">
                    Progress target: {item.progress}%
                  </div>
                </div>

                <div className="w-[88px] shrink-0">
                  <Chart
                    options={options}
                    series={[{ data: series }]}
                    type="area"
                    height={44}
                    width={88}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}