"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarClock,
  Loader2,
  MessageSquareText,
  Repeat2,
  User2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { cn } from "@/lib/utils";
import type {
  StudentLearningHistoryItem,
  StudentLearningHistoryList,
} from "@/types/guru-learning-snapshot";

type StudentHistorySheetProps = {
  studentId: string;
  studentName?: string;
  open: boolean;
  onClose: () => void;
};

function formatDateLabel(value?: string) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function MurajaahSummary({
  items,
}: {
  items: StudentLearningHistoryItem["murajaahEntries"];
}) {
  if (!items.length) {
    return <span className="text-[var(--muted-foreground)]">-</span>;
  }

  const totalMinutes = items.reduce(
    (sum, item) => sum + Number(item.durationMinutes || 0),
    0,
  );

  const pages = items
    .map((item) => Number(item.page || 0))
    .filter((page) => Number.isFinite(page) && page > 0);

  return (
    <span>
      {pages.length ? `Hal. ${pages.join(", ")}` : "Murajaah"} • {totalMinutes} menit
    </span>
  );
}

function HistoryRow({
  item,
}: {
  item: StudentLearningHistoryItem;
}) {
  return (
    <PremiumCard className="border-[var(--border)] bg-white shadow-none">
      <PremiumCardBody className="space-y-4 pt-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted-foreground)]">
              Sesi belajar
            </p>
            <h3 className="mt-1 text-[17px] font-semibold tracking-tight text-[var(--foreground)]">
              {formatDateLabel(item.sessionDate)} • {item.scheduledDay || "-"} •{" "}
              {item.scheduledTime || "-"}
            </h3>
            <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
              {item.className || "-"} • {item.teacherName || "-"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <StatusPill value={item.attendanceStatus || "unknown"} />
            <StatusPill value={item.learningStatus || "unknown"} />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted-2)] px-4 py-3">
            <div className="flex items-center gap-2 text-[var(--brand-primary-strong)]">
              <BookOpen className="h-4 w-4" />
              <p className="text-[11px] uppercase tracking-[0.14em]">Tahfizh</p>
            </div>
            <p className="mt-2 text-sm font-medium text-[var(--foreground)]">
              {item.tahfizh?.surah
                ? `${item.tahfizh.surah} • ${item.tahfizh.ayahFrom}-${item.tahfizh.ayahTo}`
                : "-"}
            </p>
            <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">
              Kualitas: {item.tahfizh?.quality || "-"}
            </p>
            {item.tahfizh?.note ? (
              <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                {item.tahfizh.note}
              </p>
            ) : null}
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted-2)] px-4 py-3">
            <div className="flex items-center gap-2 text-amber-700">
              <Repeat2 className="h-4 w-4" />
              <p className="text-[11px] uppercase tracking-[0.14em]">Murajaah</p>
            </div>
            <p className="mt-2 text-sm font-medium text-[var(--foreground)]">
              <MurajaahSummary items={item.murajaahEntries} />
            </p>
            {item.murajaahEntries.length ? (
              <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">
                {item.murajaahEntries
                  .map((entry) => entry.quality)
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3">
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <User2 className="h-4 w-4" />
              <p className="text-[11px] uppercase tracking-[0.14em]">
                Guru & kelas
              </p>
            </div>
            <p className="mt-2 text-sm text-[var(--foreground)]">
              {item.teacherName || "-"}
            </p>
            <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">
              {item.className || "-"} {item.program ? `• ${item.program}` : ""}
            </p>
          </div>

          <div className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3">
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <CalendarClock className="h-4 w-4" />
              <p className="text-[11px] uppercase tracking-[0.14em]">
                Submit laporan
              </p>
            </div>
            <p className="mt-2 text-sm text-[var(--foreground)]">
              {formatDateLabel(item.reportSubmittedAt)}
            </p>
            <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">
              Report ID: {item.reportId || "-"}
            </p>
          </div>
        </div>

        {item.note ? (
          <div className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3">
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <MessageSquareText className="h-4 w-4" />
              <p className="text-[11px] uppercase tracking-[0.14em]">
                Catatan sesi
              </p>
            </div>
            <p className="mt-2 text-sm leading-6 text-[var(--foreground)]">
              {item.note}
            </p>
          </div>
        ) : null}
      </PremiumCardBody>
    </PremiumCard>
  );
}

export function StudentHistorySheet({
  studentId,
  studentName = "",
  open,
  onClose,
}: StudentHistorySheetProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<StudentLearningHistoryList>({
    items: [],
    total: 0,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !studentId) return;

    let cancelled = false;

    async function loadHistory() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/guru/student-history?studentId=${encodeURIComponent(
            studentId,
          )}&limit=20`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        const result = (await response.json()) as {
          ok: boolean;
          data?: StudentLearningHistoryList;
          message?: string;
        };

        if (cancelled) return;

        if (!response.ok || !result.ok) {
          throw new Error(result.message || "Gagal memuat histori siswa");
        }

        setData(
          result.data || {
            items: [],
            total: 0,
          },
        );
      } catch (err) {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : "Gagal memuat histori");
        setData({
          items: [],
          total: 0,
        });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [open, studentId]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 transition-all",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <div
        className={cn(
          "absolute inset-0 bg-slate-950/30 transition-opacity",
          open ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />

      <div
        className={cn(
          "absolute right-0 top-0 h-full w-full max-w-[760px] transform border-l border-[var(--border)] bg-[var(--background)] shadow-[0_24px_60px_rgba(15,23,42,0.18)] transition-transform",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-[var(--border)] bg-white px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary)]">
                  History Sheet
                </p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-tight text-[var(--foreground)]">
                  Histori belajar siswa
                </h2>
                <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  {studentName || studentId} • lintas guru, lintas kelas, lintas jadwal
                </p>
              </div>

              <Button variant="secondary" onClick={onClose}>
                Tutup
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-[var(--muted-2)] p-4">
            {loading ? (
              <div className="flex items-center gap-2 rounded-[18px] border border-[var(--border)] bg-white px-4 py-4 text-sm text-[var(--muted-foreground)]">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat histori siswa...
              </div>
            ) : error ? (
              <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-700">
                {error}
              </div>
            ) : !data.items.length ? (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-white px-4 py-5">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  Belum ada histori sesi
                </p>
                <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Histori siswa akan muncul setelah laporan sesi tersimpan dan
                  ditulis ke collection histori belajar siswa.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {data.items.map((item) => (
                  <HistoryRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}