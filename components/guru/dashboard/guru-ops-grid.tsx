"use client";

import { AlertCircle, ClipboardList, RotateCcw, Users2 } from "lucide-react";
import dynamic from "next/dynamic";

import type { GuruOpsItem } from "@/types/guru-dashboard";
import { cn } from "@/lib/utils";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

type GuruOpsGridProps = {
  items: GuruOpsItem[];
};

const iconMap = [ClipboardList, Users2, AlertCircle, RotateCcw];

const toneMap: Record<
  NonNullable<GuruOpsItem["tone"]>,
  {
    chartColor: string;
    cardClass: string;
    iconClass: string;
  }
> = {
  default: {
    chartColor: "#94a3b8",
    cardClass: "bg-white",
    iconClass: "bg-slate-100 text-slate-700",
  },
  success: {
    chartColor: "#22c55e",
    cardClass: "bg-white",
    iconClass: "bg-emerald-50 text-emerald-700",
  },
  warning: {
    chartColor: "#f59e0b",
    cardClass: "bg-white",
    iconClass: "bg-amber-50 text-amber-700",
  },
  danger: {
    chartColor: "#ef4444",
    cardClass: "bg-white",
    iconClass: "bg-red-50 text-red-700",
  },
  info: {
    chartColor: "#0ea5e9",
    cardClass: "bg-white",
    iconClass: "bg-sky-50 text-sky-700",
  },
  primary: {
    chartColor: "#25869a",
    cardClass: "bg-white",
    iconClass: "bg-[rgba(37,134,154,0.1)] text-[var(--brand-primary-strong)]",
  },
};

export function GuruOpsGrid({ items }: GuruOpsGridProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[20px] font-semibold tracking-tight text-[var(--foreground)]">
          Operasional sesi
        </h2>
        <p className="text-[14px] leading-6 text-[var(--muted-foreground)]">
          Ini konteks kerja harian guru: sesi aktif, siswa terdekat, yang belum dinilai, dan yang perlu follow-up.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item, index) => {
          const Icon = iconMap[index] ?? ClipboardList;
          const tone = toneMap[item.tone ?? "default"];
          const series = item.sparkline ?? [40, 45, 38, 50, 46, 54, 49, 58];

          const options: any = {
            chart: {
              toolbar: { show: false },
              zoom: { enabled: false },
              sparkline: { enabled: true },
            },
            plotOptions: {
              bar: {
                columnWidth: "60%",
                barHeight: "100%",
              },
            },
            dataLabels: { enabled: false },
            colors: [tone.chartColor],
            stroke: {
              curve: "smooth",
              width: 2,
            },
            fill: {
              type: "solid",
              opacity: [0.14],
            },
            grid: { show: false },
            yaxis: { show: false },
            xaxis: { show: false },
            tooltip: { theme: "light" },
          };

          return (
            <article
              key={item.id}
              className={cn(
                "rounded-[24px] border border-[var(--border)] p-4 shadow-[var(--shadow-soft)]",
                tone.cardClass
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className={cn("flex h-11 w-11 items-center justify-center rounded-[16px]", tone.iconClass)}>
                  <Icon className="h-5 w-5" />
                </div>

                <div className="w-[92px] shrink-0">
                  <Chart
                    options={options}
                    series={[{ data: series }]}
                    type="bar"
                    height={40}
                    width={92}
                  />
                </div>
              </div>

              <div className="mt-4">
                <p className="text-[13px] text-[var(--muted-foreground)]">{item.title}</p>
                <h3 className="mt-1.5 text-[28px] font-semibold tracking-tight leading-none text-[var(--foreground)]">
                  {item.value}
                </h3>
                {item.helper ? (
                  <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                    {item.helper}
                  </p>
                ) : null}
              </div>

              <div className="mt-4 rounded-[16px] bg-[var(--muted)] px-3 py-2 text-[11px] font-medium text-[var(--muted-foreground)]">
                Ini blok operasional, bukan KPI personal utama.
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}