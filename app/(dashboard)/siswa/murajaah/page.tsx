"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Clock3,
  Plus,
  RefreshCcw,
  Layers3,
  CheckCircle2,
  UserRound,
  CalendarDays,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import {
  getStudentHeatmapApi,
  getStudentMurajaahLogsApi,
  submitStandaloneMurajaahApi,
} from "@/lib/api/murajaah";
import type {
  MurajaahLogRecord,
  StudentMurajaahHeatmapBundle,
} from "@/types/murajaah-heatmap";

type StudentMeResponse = {
  ok?: boolean;
  profile?: {
    studentId: string;
    fullName: string;
    phone: string;
    email: string;
    className: string;
    program: string;
    memberStatus: string;
    billingStatus: string;
    accessTier: string;
  };
  message?: string;
};

type HeatmapCell = StudentMurajaahHeatmapBundle["cells"][number];

const JUZ_PAGE_RANGES = [
  { juz: 1, start: 1, end: 21 },
  { juz: 2, start: 22, end: 41 },
  { juz: 3, start: 42, end: 61 },
  { juz: 4, start: 62, end: 81 },
  { juz: 5, start: 82, end: 101 },
  { juz: 6, start: 102, end: 121 },
  { juz: 7, start: 122, end: 141 },
  { juz: 8, start: 142, end: 161 },
  { juz: 9, start: 162, end: 181 },
  { juz: 10, start: 182, end: 201 },
  { juz: 11, start: 202, end: 221 },
  { juz: 12, start: 222, end: 241 },
  { juz: 13, start: 242, end: 261 },
  { juz: 14, start: 262, end: 281 },
  { juz: 15, start: 282, end: 301 },
  { juz: 16, start: 302, end: 321 },
  { juz: 17, start: 322, end: 341 },
  { juz: 18, start: 342, end: 361 },
  { juz: 19, start: 362, end: 381 },
  { juz: 20, start: 382, end: 401 },
  { juz: 21, start: 402, end: 421 },
  { juz: 22, start: 422, end: 441 },
  { juz: 23, start: 442, end: 461 },
  { juz: 24, start: 462, end: 481 },
  { juz: 25, start: 482, end: 501 },
  { juz: 26, start: 502, end: 521 },
  { juz: 27, start: 522, end: 541 },
  { juz: 28, start: 542, end: 561 },
  { juz: 29, start: 562, end: 581 },
  { juz: 30, start: 582, end: 604 },
] as const;

function parseDisplayDate(value: string) {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatStudyDate(value: string) {
  const date = parseDisplayDate(value);
  if (!date) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(date);
}

function formatSourceType(sourceType: string) {
  if (sourceType === "teacher") return "Laporan Guru";
  if (sourceType === "student") return "Input Siswa";
  return sourceType || "Dicatat";
}

function getLegendMeta(totalMinutes: number) {
  if (totalMinutes > 300) {
    return {
      label: "Mutqin",
      helper: "> 300 menit",
      wrap: "border-sky-300 bg-sky-100 text-sky-900",
    };
  }

  if (totalMinutes >= 121) {
    return {
      label: "Lekat",
      helper: "121–300 menit",
      wrap: "border-emerald-300 bg-emerald-100 text-emerald-900",
    };
  }

  if (totalMinutes >= 61) {
    return {
      label: "Kuat",
      helper: "61–120 menit",
      wrap: "border-amber-300 bg-amber-100 text-amber-900",
    };
  }

  if (totalMinutes >= 21) {
    return {
      label: "Lemah+",
      helper: "21–60 menit",
      wrap: "border-orange-300 bg-orange-100 text-orange-900",
    };
  }

  return {
    label: "Sangat Lemah",
    helper: "0–20 menit",
    wrap: "border-slate-300 bg-slate-100 text-slate-800",
  };
}

function getHeatmapTileClasses(totalMinutes: number) {
  if (totalMinutes > 300) {
    return {
      wrap: "border-sky-300 bg-[linear-gradient(180deg,rgba(96,165,250,0.22),rgba(255,255,255,0.96))] text-slate-900 shadow-[0_10px_24px_rgba(59,130,246,0.12)]",
      page: "text-slate-900",
      minute: "text-sky-800",
      helper: "text-sky-700",
    };
  }

  if (totalMinutes >= 121) {
    return {
      wrap: "border-emerald-300 bg-[linear-gradient(180deg,rgba(52,211,153,0.22),rgba(255,255,255,0.96))] text-slate-900 shadow-[0_10px_24px_rgba(16,185,129,0.10)]",
      page: "text-slate-900",
      minute: "text-emerald-800",
      helper: "text-emerald-700",
    };
  }

  if (totalMinutes >= 61) {
    return {
      wrap: "border-amber-300 bg-[linear-gradient(180deg,rgba(251,191,36,0.22),rgba(255,255,255,0.96))] text-slate-900 shadow-[0_10px_24px_rgba(245,158,11,0.10)]",
      page: "text-slate-900",
      minute: "text-amber-800",
      helper: "text-amber-700",
    };
  }

  if (totalMinutes >= 21) {
    return {
      wrap: "border-orange-300 bg-[linear-gradient(180deg,rgba(251,146,60,0.20),rgba(255,255,255,0.96))] text-slate-900 shadow-[0_10px_24px_rgba(249,115,22,0.10)]",
      page: "text-slate-900",
      minute: "text-orange-800",
      helper: "text-orange-700",
    };
  }

  return {
    wrap: "border-slate-200 bg-[linear-gradient(180deg,rgba(226,232,240,0.72),rgba(255,255,255,0.98))] text-slate-900 shadow-[0_8px_18px_rgba(15,23,42,0.05)]",
    page: "text-slate-800",
    minute: "text-slate-700",
    helper: "text-slate-500",
  };
}

function getJuzNumber(page: number) {
  const range = JUZ_PAGE_RANGES.find(
    (item) => page >= item.start && page <= item.end,
  );
  return range?.juz ?? null;
}

export default function StudentMurajaahPage() {
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [heatmap, setHeatmap] = useState<StudentMurajaahHeatmapBundle | null>(
    null,
  );
  const [logs, setLogs] = useState<MurajaahLogRecord[]>([]);
  const [selectedJuz, setSelectedJuz] = useState<number>(30);
  const [draftPage, setDraftPage] = useState("");
  const [draftMinutes, setDraftMinutes] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const meResponse = await fetch("/api/auth/siswa/me", {
        cache: "no-store",
      });

      const meJson = (await meResponse.json()) as StudentMeResponse;

      if (!meResponse.ok || !meJson.ok || !meJson.profile?.studentId) {
        throw new Error(meJson.message || "Session siswa tidak ditemukan.");
      }

      const nextStudentId = meJson.profile.studentId;
      const nextStudentName = meJson.profile.fullName || meJson.profile.studentId;

      setStudentId(nextStudentId);
      setStudentName(nextStudentName);

      const [heatmapResponse, logsResponse] = await Promise.all([
        getStudentHeatmapApi(nextStudentId),
        getStudentMurajaahLogsApi(nextStudentId),
      ]);

      setHeatmap(heatmapResponse.data);
      setLogs(logsResponse.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data murajaah siswa",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const teacherLogs = useMemo(
    () => logs.filter((log) => log.sourceType === "teacher"),
    [logs],
  );

  const selfLogs = useMemo(
    () => logs.filter((log) => log.sourceType !== "teacher"),
    [logs],
  );

  const latestTeacherLog = useMemo(() => {
    if (!teacherLogs.length) return null;
    return [...teacherLogs].sort((a, b) => {
      const aTime = parseDisplayDate(a.date)?.getTime() || 0;
      const bTime = parseDisplayDate(b.date)?.getTime() || 0;
      return bTime - aTime;
    })[0];
  }, [teacherLogs]);

  const totalMutqinPages = useMemo(
    () =>
      heatmap?.cells.filter((cell) => Number(cell.totalMinutes || 0) > 300)
        .length || 0,
    [heatmap],
  );

  const totalLekatPages = useMemo(
    () =>
      heatmap?.cells.filter((cell) => {
        const minutes = Number(cell.totalMinutes || 0);
        return minutes >= 121 && minutes <= 300;
      }).length || 0,
    [heatmap],
  );

  const totalKuatPages = useMemo(
    () =>
      heatmap?.cells.filter((cell) => {
        const minutes = Number(cell.totalMinutes || 0);
        return minutes >= 61 && minutes <= 120;
      }).length || 0,
    [heatmap],
  );

  const totalLemahPlusPages = useMemo(
    () =>
      heatmap?.cells.filter((cell) => {
        const minutes = Number(cell.totalMinutes || 0);
        return minutes >= 21 && minutes <= 60;
      }).length || 0,
    [heatmap],
  );

  const totalSangatLemahPages = useMemo(
    () =>
      heatmap?.cells.filter((cell) => Number(cell.totalMinutes || 0) <= 20)
        .length || 0,
    [heatmap],
  );

  const teacherMurajaahMinutes = useMemo(
    () =>
      teacherLogs.reduce(
        (sum, item) => sum + Number(item.durationMinutes || 0),
        0,
      ),
    [teacherLogs],
  );

  const selfMurajaahMinutes = useMemo(
    () =>
      selfLogs.reduce((sum, item) => sum + Number(item.durationMinutes || 0), 0),
    [selfLogs],
  );

  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const aTime = parseDisplayDate(a.date)?.getTime() || 0;
      const bTime = parseDisplayDate(b.date)?.getTime() || 0;
      return bTime - aTime;
    });
  }, [logs]);

  const groupedByJuz = useMemo(() => {
    const map = new Map<number, HeatmapCell[]>();

    for (const range of JUZ_PAGE_RANGES) {
      map.set(range.juz, []);
    }

    for (const cell of heatmap?.cells || []) {
      const juz = getJuzNumber(Number(cell.page || 0));
      if (!juz) continue;
      const current = map.get(juz) || [];
      current.push(cell);
      map.set(juz, current);
    }

    for (const [juz, items] of map.entries()) {
      map.set(
        juz,
        items.sort((a, b) => Number(a.page || 0) - Number(b.page || 0)),
      );
    }

    return map;
  }, [heatmap]);

  const selectedJuzCells = useMemo(() => {
    return groupedByJuz.get(selectedJuz) || [];
  }, [groupedByJuz, selectedJuz]);

  const selectedJuzRange = useMemo(() => {
    return JUZ_PAGE_RANGES.find((item) => item.juz === selectedJuz) || null;
  }, [selectedJuz]);

  const submitSelfMurajaah = async () => {
    try {
      if (!studentId || !studentName) {
        throw new Error("Session siswa belum siap.");
      }

      const page = Number(draftPage || 0);
      const durationMinutes = Number(draftMinutes || 0);

      if (!page || page < 1 || page > 604) {
        throw new Error("Halaman murajaah harus diisi 1 sampai 604.");
      }

      if (!durationMinutes || durationMinutes <= 0) {
        throw new Error("Jumlah menit murajaah harus lebih dari 0.");
      }

      setIsSubmitting(true);
      setError("");
      setSaveMessage("");

      const response = await submitStandaloneMurajaahApi({
        studentId,
        studentName,
        entries: [
          {
            page,
            durationMinutes,
            quality: "",
            note: "",
          },
        ],
      });

      setHeatmap(response.heatmap);
      await loadData();
      setDraftPage("");
      setDraftMinutes("");
      setSaveMessage(`Murajaah halaman ${page} selama ${durationMinutes} menit berhasil disimpan.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal submit murajaah siswa",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell>
      <Topbar
        title="Murajaah Saya"
        subtitle="Lihat hasil murajaah dari guru, pantau kekuatan hafalan per halaman, dan isi murajaah mandiri."
      />

      {isLoading ? (
        <LoadingState title="Memuat heatmap murajaah" />
      ) : error && !heatmap && !logs.length ? (
        <ErrorState
          title="Gagal memuat murajaah siswa"
          description={error}
          onAction={() => void loadData()}
        />
      ) : (
        <div className="space-y-5">
          <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-4xl">
                <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  <Layers3 className="h-3.5 w-3.5" />
                  Heatmap Murajaah Hafalan
                </div>

                <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[34px]">
                  Heatmap murajaah per halaman per Juz
                </h2>

                <p className="mt-2 max-w-3xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                  Input mandiri sekarang cukup halaman dan menit. Riwayat tetap
                  ditampilkan berdasarkan tanggal belajar, bukan tanggal input.
                </p>
              </div>

              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>

          {error ? (
            <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          {saveMessage ? (
            <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {saveMessage}
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Murajaah Terakhir"
              value={latestTeacherLog ? `Hal. ${latestTeacherLog.page}` : "-"}
              helper={
                latestTeacherLog
                  ? `${latestTeacherLog.durationMinutes} menit • ${formatStudyDate(latestTeacherLog.date)}`
                  : "Belum ada laporan guru"
              }
              icon={<CalendarDays className="h-5 w-5" />}
            />
            <KpiCard
              title="Total Menit"
              value={`${heatmap?.totalMinutes || 0}`}
              helper="Akumulasi seluruh murajaah"
              icon={<Clock3 className="h-5 w-5" />}
            />
            <KpiCard
              title="Halaman Terpantau"
              value={`${heatmap?.totalPagesTracked || 0}`}
              helper="Jumlah halaman yang punya jejak"
              icon={<BookOpen className="h-5 w-5" />}
            />
            <KpiCard
              title="Lekat + Mutqin"
              value={`${totalLekatPages + totalMutqinPages}`}
              helper="Halaman yang sudah kuat"
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone="success"
            />
          </div>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Legenda"
              title="Legenda durasi murajaah"
              description="Kategori lemah sekarang dipecah jadi 0–20 dan 21–60 menit."
            />
            <PremiumCardBody>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                <div className="rounded-[20px] border border-slate-300 bg-slate-100 p-4 text-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-xl bg-slate-400" />
                    <div>
                      <p className="font-semibold">0–20 menit</p>
                      <p className="text-sm opacity-80">
                        Sangat Lemah • {totalSangatLemahPages} halaman
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[20px] border border-orange-300 bg-orange-100 p-4 text-orange-900">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-xl bg-orange-400" />
                    <div>
                      <p className="font-semibold">21–60 menit</p>
                      <p className="text-sm opacity-80">
                        Lemah+ • {totalLemahPlusPages} halaman
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[20px] border border-amber-300 bg-amber-100 p-4 text-amber-900">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-xl bg-amber-400" />
                    <div>
                      <p className="font-semibold">61–120 menit</p>
                      <p className="text-sm opacity-80">
                        Kuat • {totalKuatPages} halaman
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[20px] border border-emerald-300 bg-emerald-100 p-4 text-emerald-900">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-xl bg-emerald-500" />
                    <div>
                      <p className="font-semibold">121–300 menit</p>
                      <p className="text-sm opacity-80">
                        Lekat • {totalLekatPages} halaman
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[20px] border border-sky-300 bg-sky-100 p-4 text-sky-900">
                  <div className="flex items-center gap-3">
                    <span className="h-8 w-8 rounded-xl bg-sky-500" />
                    <div>
                      <p className="font-semibold">&gt; 300 menit</p>
                      <p className="text-sm opacity-80">
                        Mutqin • {totalMutqinPages} halaman
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
            <PremiumCard className="overflow-hidden">
              <PremiumCardHeader
                eyebrow="Heatmap"
                title={`Heatmap Juz ${selectedJuz}`}
                description={
                  selectedJuzRange
                    ? `Halaman ${selectedJuzRange.start}–${selectedJuzRange.end}`
                    : "Pilih juz untuk melihat halaman-halamannya."
                }
              />
              <PremiumCardBody className="space-y-5">
                <div className="flex flex-wrap gap-2">
                  {JUZ_PAGE_RANGES.map((item) => {
                    const active = selectedJuz === item.juz;

                    return (
                      <button
                        key={item.juz}
                        type="button"
                        onClick={() => setSelectedJuz(item.juz)}
                        className={
                          active
                            ? "inline-flex items-center rounded-full border border-[rgba(37,134,154,0.24)] bg-[rgba(37,134,154,0.1)] px-4 py-2 text-sm font-medium text-[var(--brand-primary-strong)]"
                            : "inline-flex items-center rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--muted-foreground)]"
                        }
                      >
                        Juz {item.juz}
                      </button>
                    );
                  })}
                </div>

                {selectedJuzCells.length ? (
                  <div className="grid grid-cols-5 gap-3">
                    {selectedJuzCells.map((cell) => {
                      const minutes = Number(cell.totalMinutes || 0);
                      const tone = getHeatmapTileClasses(minutes);
                      const legend = getLegendMeta(minutes);

                      return (
                        <div
                          key={cell.id}
                          className={`aspect-square rounded-[22px] border p-3 transition-all duration-200 hover:-translate-y-0.5 ${tone.wrap}`}
                        >
                          <div className="flex h-full flex-col justify-between">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
                                Hlm
                              </p>
                              <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-semibold ${legend.wrap}`}
                              >
                                {legend.label}
                              </span>
                            </div>

                            <div className="flex flex-1 items-center justify-center">
                              <p
                                className={`text-[34px] font-bold leading-none tracking-tight ${tone.page}`}
                              >
                                {cell.page}
                              </p>
                            </div>

                            <div className="text-center">
                              <p className={`text-[14px] font-semibold ${tone.minute}`}>
                                {minutes} menit
                              </p>
                              <p className={`mt-0.5 text-[10px] font-medium ${tone.helper}`}>
                                {legend.helper}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-[22px] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                    Belum ada data heatmap untuk juz ini.
                  </div>
                )}
              </PremiumCardBody>
            </PremiumCard>

            <div className="space-y-5">
              <PremiumCard>
                <PremiumCardHeader
                  eyebrow="Ringkasan"
                  title={studentName || "Siswa"}
                  description={`Student ID: ${studentId || "-"}`}
                />
                <PremiumCardBody className="space-y-3">
                  <div className="rounded-[20px] border border-[var(--border)] bg-[var(--muted)] p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                      Laporan guru terakhir
                    </p>
                    <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                      {latestTeacherLog
                        ? `Halaman ${latestTeacherLog.page}`
                        : "Belum ada input guru"}
                    </p>
                    <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">
                      {latestTeacherLog
                        ? `${formatStudyDate(latestTeacherLog.date)} • ${latestTeacherLog.durationMinutes} menit`
                        : "Data muncul ketika guru sudah menginput murajaah."}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                        Histori Guru
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                        {teacherLogs.length}
                      </p>
                    </div>

                    <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                        Histori Mandiri
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                        {selfLogs.length}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                        Menit Guru
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                        {teacherMurajaahMinutes}
                      </p>
                    </div>

                    <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                        Menit Mandiri
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                        {selfMurajaahMinutes}
                      </p>
                    </div>
                  </div>
                </PremiumCardBody>
              </PremiumCard>

              <PremiumCard>
                <PremiumCardHeader
                  eyebrow="Input Mandiri"
                  title="Isi murajaah di luar KBM"
                  description="Cukup isi halaman dan menit."
                  action={
                    <Button variant="secondary" disabled>
                      <Plus className="h-4 w-4" />
                      Sederhana
                    </Button>
                  }
                />
                <PremiumCardBody className="space-y-3">
                  <div className="rounded-[22px] border border-[var(--border)] bg-[linear-gradient(180deg,rgba(37,134,154,0.05),rgba(255,255,255,0.95))] p-4">
                    <div className="grid gap-3">
                      <input
                        value={draftPage}
                        onChange={(e) => setDraftPage(e.target.value)}
                        className="flex h-11 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm"
                        placeholder="Halaman, misal 582"
                        type="number"
                        min={1}
                        max={604}
                      />
                      <input
                        value={draftMinutes}
                        onChange={(e) => setDraftMinutes(e.target.value)}
                        className="flex h-11 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm"
                        placeholder="Menit, misal 10"
                        type="number"
                        min={1}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      onClick={() => void submitSelfMurajaah()}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <Clock3 className="h-4 w-4 animate-pulse" />
                      ) : (
                        <BookOpen className="h-4 w-4" />
                      )}
                      {isSubmitting ? "Menyimpan..." : "Simpan Murajaah"}
                    </Button>

                    <Button variant="secondary" onClick={() => void loadData()}>
                      <RefreshCcw className="h-4 w-4" />
                      Refresh
                    </Button>
                  </div>
                </PremiumCardBody>
              </PremiumCard>
            </div>
          </div>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="History"
              title="Riwayat murajaah terbaru"
              description="Gabungan laporan guru saat KBM dan input siswa di luar KBM berdasarkan tanggal belajar."
            />
            <PremiumCardBody className="space-y-3">
              {sortedLogs.slice(0, 20).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-3 rounded-[22px] border border-[var(--border)] bg-white p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-[var(--foreground)]">
                        Halaman {log.page} • {log.durationMinutes} menit
                      </p>
                      <StatusPill value={formatSourceType(log.sourceType)} />
                      {log.quality ? <StatusPill value={log.quality} /> : null}
                    </div>

                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      Tanggal belajar: {formatStudyDate(log.date)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <div className="inline-flex items-center gap-2 rounded-full bg-[var(--muted)] px-3 py-1 text-xs">
                      <Clock3 className="h-3.5 w-3.5" />
                      {log.durationMinutes} menit
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-[var(--muted)] px-3 py-1 text-xs">
                      {log.sourceType === "teacher" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <UserRound className="h-3.5 w-3.5" />
                      )}
                      {formatSourceType(log.sourceType)}
                    </div>
                  </div>
                </div>
              ))}

              {!sortedLogs.length ? (
                <div className="rounded-[22px] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada log murajaah.
                </div>
              ) : null}
            </PremiumCardBody>
          </PremiumCard>
        </div>
      )}
    </DashboardShell>
  );
}