"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Clock3, RefreshCcw, Users } from "lucide-react";

import type { GuruScheduleItem, GuruScheduleStatus } from "@/types/guru-dashboard";
import { PremiumCard, PremiumCardBody, PremiumCardHeader } from "@/components/dashboard/premium/premium-card";

type GuruScheduleCardProps = {
  todayItems: GuruScheduleItem[];
  upcomingItems: GuruScheduleItem[];
};

const statusMap: Record<
  GuruScheduleStatus,
  {
    label: string;
    className: string;
  }
> = {
  soon: {
    label: "Segera",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  ongoing: {
    label: "Sedang berjalan",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  completed: {
    label: "Selesai",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  rescheduled: {
    label: "Reschedule",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  "need-report": {
    label: "Butuh laporan",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

export function GuruScheduleCard({
  todayItems,
  upcomingItems,
}: GuruScheduleCardProps) {
  const [activeTab, setActiveTab] = useState<"today" | "upcoming">("today");

  const activeItems = useMemo(
    () => (activeTab === "today" ? todayItems : upcomingItems),
    [activeTab, todayItems, upcomingItems]
  );

  return (
    <PremiumCard className="overflow-hidden">
      <PremiumCardHeader
        eyebrow="Jadwal & Roster"
        title="Jadwal ringkas gaya table"
        description="Bagian jadwal dibuat lebih dekat ke pola Dashcode: tab sederhana, status jelas, dan kolom lebih mudah dibaca."
        action={
          <div className="inline-flex rounded-[16px] border border-[var(--border)] bg-[var(--muted)] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("today")}
              className={[
                "rounded-[12px] px-4 py-2 text-sm font-medium transition-all",
                activeTab === "today"
                  ? "bg-white text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)]",
              ].join(" ")}
            >
              Hari ini
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upcoming")}
              className={[
                "rounded-[12px] px-4 py-2 text-sm font-medium transition-all",
                activeTab === "upcoming"
                  ? "bg-white text-[var(--foreground)] shadow-sm"
                  : "text-[var(--muted-foreground)]",
              ].join(" ")}
            >
              Berikutnya
            </button>
          </div>
        }
      />

      <PremiumCardBody className="p-0">
        <div className="overflow-x-auto">
          <div className="min-w-[940px]">
            <div className="grid grid-cols-[1.5fr_1fr_0.9fr_0.7fr_0.9fr_0.9fr] gap-4 border-b border-[var(--border)] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
              <div>Kelas</div>
              <div>Jadwal</div>
              <div>Status</div>
              <div>Siswa</div>
              <div>Belum dinilai</div>
              <div>Follow-up</div>
            </div>

            {activeItems.length ? (
              activeItems.map((item) => {
                const status = statusMap[item.status];

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-[1.5fr_1fr_0.9fr_0.7fr_0.9fr_0.9fr] gap-4 border-b border-[var(--border)] px-5 py-4 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--foreground)]">
                        {item.className}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[var(--muted-foreground)]">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {item.programName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {item.roomLabel}
                        </span>
                      </div>
                    </div>

                    <div className="text-sm text-[var(--foreground)]">
                      <div className="font-semibold">{item.scheduleLabel}</div>
                      <div className="mt-1 inline-flex items-center gap-1 text-[12px] text-[var(--muted-foreground)]">
                        <Clock3 className="h-3.5 w-3.5" />
                        {item.startTime} - {item.endTime}
                      </div>
                    </div>

                    <div>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-[var(--foreground)]">
                      {item.studentCount}
                    </div>

                    <div className="text-sm font-semibold text-[var(--foreground)]">
                      {item.needsEvaluationCount}
                    </div>

                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--muted)] px-2.5 py-1 text-[11px] font-semibold text-[var(--foreground)]">
                        <RefreshCcw className="h-3.5 w-3.5" />
                        {item.followUpCount}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="px-5 py-10 text-center text-sm text-[var(--muted-foreground)]">
                Belum ada jadwal.
              </div>
            )}
          </div>
        </div>
      </PremiumCardBody>
    </PremiumCard>
  );
}