"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  TimerReset,
  Users,
  AlertTriangle,
  RefreshCcw,
  User2,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { TrendCard } from "@/components/analytics/trend-card";
import { ScheduleBoard } from "@/components/scheduler/schedule-board";
import { ActivityTimeline } from "@/components/analytics/activity-timeline";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { getGuruClassesApi } from "@/lib/api/teacher-session";
import type { TeacherClassListItem } from "@/types/teacher-session";
import { cn } from "@/lib/utils";

type EvalMode = "tahsin" | "tahfizh" | "murajaah";
type RealTimeStatus = "ongoing" | "upcoming_today" | "later" | "past";

type TeacherProfile = {
  teacherId: string;
  username: string;
  fullName: string;
  role: string;
};

type ParsedSchedule = {
  day: string;
  time: string;
  hour: number | null;
  minute: number | null;
};

type TeacherClassView = {
  id: string;
  name: string;
  teacher: string;
  timeLabel: string;
  studentCount: number;
  status: "upcoming" | "ongoing" | "done";
  needReport: boolean;
  program: string;
  atRisk: number;
  unpaid: number;
  realTimeStatus: RealTimeStatus;
  todayMatch: boolean;
  parsed: ParsedSchedule;
};

const DAY_ORDER = [
  "minggu",
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
];

const DAY_NAME_MAP: Record<number, string> = {
  0: "minggu",
  1: "senin",
  2: "selasa",
  3: "rabu",
  4: "kamis",
  5: "jumat",
  6: "sabtu",
};

function SectionEyebrow({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-primary)]",
        className,
      )}
    >
      {children}
    </p>
  );
}

function SoftInfoCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted-2)] p-4">
      <p className="text-[11px] text-[var(--muted-foreground)]">{label}</p>
      <h3 className="mt-2 text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
        {value}
      </h3>
      {description ? (
        <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function ClassStatusBadge({
  status,
}: {
  status: "upcoming" | "ongoing" | "done";
}) {
  const style =
    status === "ongoing"
      ? "bg-emerald-50 text-emerald-700"
      : status === "done"
        ? "bg-slate-100 text-slate-700"
        : "bg-amber-50 text-amber-700";

  const label =
    status === "ongoing"
      ? "Sedang berjalan"
      : status === "done"
        ? "Selesai / Lewat"
        : "Akan datang";

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
        style,
      )}
    >
      {label}
    </span>
  );
}

function QuickModuleCard({
  href,
  icon,
  title,
  description,
}: {
  href?: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  const content = (
    <div className="rounded-[18px] bg-[var(--muted)] p-4 transition-all hover:bg-[var(--muted-2)] hover:shadow-[0_10px_22px_rgba(15,23,42,0.04)]">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-white text-[var(--brand-primary-strong)] shadow-[0_8px_18px_rgba(15,23,42,0.05)]">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[var(--foreground)]">
            {title}
          </p>
          <p className="mt-0.5 text-[12px] leading-5 text-[var(--muted-foreground)]">
            {description}
          </p>
        </div>
      </div>
    </div>
  );

  if (href) return <Link href={href}>{content}</Link>;
  return content;
}

function AttentionCard({
  id,
  title,
  schedule,
  students,
}: {
  id: string;
  title: string;
  schedule: string;
  students: number;
}) {
  return (
    <div className="rounded-[18px] border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px] bg-white text-amber-700 shadow-sm">
          <TimerReset className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-[14px] font-semibold text-[var(--foreground)]">
              {title}
            </p>
            <span className="inline-flex rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-700">
              Perlu tindak lanjut
            </span>
          </div>

          <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
            {schedule}
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
            {students} siswa
          </p>

          <div className="mt-3">
            <Link href={`/guru/kelas/${id}`}>
              <Button size="sm" variant="secondary">
                Lanjutkan
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function getModeLabel(mode: EvalMode) {
  if (mode === "tahsin") return "Tahsin";
  if (mode === "tahfizh") return "Tahfizh";
  return "Murajaah";
}

function getModeDescription(mode: EvalMode) {
  if (mode === "tahsin") return "Lanjut input evaluasi tahsin";
  if (mode === "tahfizh") return "Lanjut input setoran tahfizh";
  return "Lanjut input murajaah";
}

function getNeedReport(item: TeacherClassListItem) {
  return item.status === "Warning" || item.status === "Regroup";
}

function parseScheduleLabel(value: string) {
  return value || "-";
}

function normalizeText(value: string) {
  return String(value || "").trim().toLowerCase();
}

function parseDayAndTime(schedule: string): ParsedSchedule {
  const raw = String(schedule || "");
  const parts = raw
    .split("•")
    .map((part) => part.trim())
    .filter(Boolean);

  let day = "";
  let time = "";

  for (const part of parts) {
    const normalized = normalizeText(part);
    if (DAY_ORDER.includes(normalized)) {
      day = normalized;
    }

    if (/\d{1,2}[.:]\d{2}/.test(part)) {
      time = part.replace(":", ".");
    }
  }

  if (!day && parts.length > 0) {
    const first = normalizeText(parts[0]);
    if (DAY_ORDER.includes(first)) {
      day = first;
    }
  }

  const timeMatch = time.match(/(\d{1,2})[.:](\d{2})/);
  const hour = timeMatch ? Number(timeMatch[1]) : null;
  const minute = timeMatch ? Number(timeMatch[2]) : null;

  return { day, time, hour, minute };
}

function buildScheduleBoardSlots(items: TeacherClassListItem[]) {
  return items
    .filter((item) => item.schedule && item.schedule !== "-")
    .flatMap((item) => {
      const parsed = parseDayAndTime(item.schedule);
      const dayLabel = parsed.day
        ? parsed.day.charAt(0).toUpperCase() + parsed.day.slice(1)
        : "-";
      const timeLabel = parsed.time || "-";

      return [
        {
          day: dayLabel,
          time: timeLabel,
          title: item.name,
          subtitle: `${item.teacher} • ${item.active} siswa`,
          tone:
            item.status === "Sehat"
              ? ("success" as const)
              : item.status === "Warning"
                ? ("warning" as const)
                : ("danger" as const),
        },
      ];
    });
}

async function getGuruProfileApi(): Promise<TeacherProfile | null> {
  const response = await fetch("/api/auth/guru/me", {
    method: "GET",
    cache: "no-store",
  });

  const json = (await response.json()) as {
    ok?: boolean;
    profile?: TeacherProfile;
    message?: string;
  };

  if (!response.ok || !json.ok) {
    throw new Error(json.message || "Gagal memuat profil guru.");
  }

  return json.profile ?? null;
}

function deriveRealtimeStatus(
  parsed: ParsedSchedule,
  now: Date,
): RealTimeStatus {
  const todayName = DAY_NAME_MAP[now.getDay()];
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (!parsed.day || parsed.hour === null || parsed.minute === null) {
    return "later";
  }

  if (parsed.day !== todayName) {
    return "later";
  }

  const classStartMinutes = parsed.hour * 60 + parsed.minute;
  const classEndMinutes = classStartMinutes + 90;

  if (nowMinutes >= classStartMinutes && nowMinutes <= classEndMinutes) {
    return "ongoing";
  }

  if (nowMinutes < classStartMinutes) {
    return "upcoming_today";
  }

  return "past";
}

function mapRealtimeToBadgeStatus(
  realtime: RealTimeStatus,
): "upcoming" | "ongoing" | "done" {
  if (realtime === "ongoing") return "ongoing";
  if (realtime === "upcoming_today") return "upcoming";
  return "done";
}

export default function GuruDashboardPage() {
  const [selectedMode, setSelectedMode] = useState<EvalMode>("tahfizh");
  const [items, setItems] = useState<TeacherClassListItem[]>([]);
  const [source, setSource] = useState("unknown");
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadClasses = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const [classResponse, profileResponse] = await Promise.all([
        getGuruClassesApi(),
        getGuruProfileApi(),
      ]);

      setItems(Array.isArray(classResponse.items) ? classResponse.items : []);
      setSource(classResponse.source || "unknown");
      setProfile(profileResponse);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat dashboard guru",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const teacherClasses = useMemo(() => {
    const now = new Date();

    return items.map((item) => {
      const parsed = parseDayAndTime(item.schedule || "");
      const realTimeStatus = deriveRealtimeStatus(parsed, now);

      return {
        id: item.id,
        name: item.name,
        teacher: item.teacher,
        timeLabel: parseScheduleLabel(item.schedule),
        studentCount: item.active || 0,
        status: mapRealtimeToBadgeStatus(realTimeStatus),
        needReport: getNeedReport(item),
        program: item.program,
        atRisk: item.atRisk || 0,
        unpaid: item.unpaid || 0,
        realTimeStatus,
        todayMatch: parsed.day === DAY_NAME_MAP[now.getDay()],
        parsed,
      } satisfies TeacherClassView;
    });
  }, [items]);

  const sortedTeacherClasses = useMemo(() => {
    const priority = (item: TeacherClassView) => {
      if (item.realTimeStatus === "ongoing") return 1;
      if (item.realTimeStatus === "upcoming_today") return 2;
      if (item.todayMatch) return 3;
      return 4;
    };

    return [...teacherClasses].sort((a, b) => {
      const pDiff = priority(a) - priority(b);
      if (pDiff !== 0) return pDiff;

      const aMinutes =
        a.parsed.hour !== null && a.parsed.minute !== null
          ? a.parsed.hour * 60 + a.parsed.minute
          : 9999;
      const bMinutes =
        b.parsed.hour !== null && b.parsed.minute !== null
          ? b.parsed.hour * 60 + b.parsed.minute
          : 9999;

      if (a.todayMatch && b.todayMatch) {
        return aMinutes - bMinutes;
      }

      return a.name.localeCompare(b.name, "id", { sensitivity: "base" });
    });
  }, [teacherClasses]);

  const displayTeacherName = useMemo(() => {
    if (profile?.fullName) return profile.fullName;
    if (sortedTeacherClasses[0]?.teacher) return sortedTeacherClasses[0].teacher;
    return "-";
  }, [profile, sortedTeacherClasses]);

  const activeClass = useMemo(() => {
    return (
      sortedTeacherClasses.find((item) => item.realTimeStatus === "ongoing") ||
      sortedTeacherClasses.find((item) => item.realTimeStatus === "upcoming_today") ||
      sortedTeacherClasses.find((item) => item.todayMatch) ||
      sortedTeacherClasses[0]
    );
  }, [sortedTeacherClasses]);

  const totalStudentsToday = useMemo(
    () => sortedTeacherClasses.reduce((sum, item) => sum + item.studentCount, 0),
    [sortedTeacherClasses],
  );

  const healthyCount = useMemo(
    () => items.filter((item) => item.status === "Sehat").length,
    [items],
  );

  const warningCount = useMemo(
    () => items.filter((item) => item.status === "Warning").length,
    [items],
  );

  const regroupCount = useMemo(
    () => items.filter((item) => item.status === "Regroup").length,
    [items],
  );

  const modeOptions: {
    key: EvalMode;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: "tahsin",
      label: "Tahsin",
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
    {
      key: "tahfizh",
      label: "Tahfizh",
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      key: "murajaah",
      label: "Murajaah",
      icon: <BookOpen className="h-4 w-4" />,
    },
  ];

  const classHref = activeClass ? `/guru/kelas/${activeClass.id}` : "/guru/kelas";

  const timelineItems = useMemo(() => {
    const result: {
      title: string;
      time: string;
      description: string;
      tone: "default" | "warning" | "danger";
    }[] = [];

    if (activeClass) {
      result.push({
        title:
          activeClass.realTimeStatus === "ongoing"
            ? `${activeClass.name} sedang berlangsung`
            : activeClass.todayMatch
              ? `${activeClass.name} menjadi fokus hari ini`
              : `${activeClass.name} menjadi fokus berikutnya`,
        time: activeClass.timeLabel,
        description: `${activeClass.studentCount} siswa • ${activeClass.program}`,
        tone: activeClass.realTimeStatus === "ongoing" ? "default" : "warning",
      });
    }

    if (sortedTeacherClasses.some((item) => item.needReport)) {
      const pending = sortedTeacherClasses.filter((item) => item.needReport);
      result.push({
        title: "Ada kelas yang perlu laporan",
        time: "Hari ini",
        description: `${pending.length} kelas masih perlu ditindaklanjuti.`,
        tone: "warning",
      });
    }

    if (warningCount > 0 || regroupCount > 0) {
      result.push({
        title: "Perlu perhatian operasional",
        time: "Monitoring",
        description: `Warning ${warningCount} kelas • Regroup ${regroupCount} kelas.`,
        tone: "danger",
      });
    }

    result.push({
      title: `Mode kerja aktif: ${getModeLabel(selectedMode)}`,
      time: "Sekarang",
      description: getModeDescription(selectedMode),
      tone: "default",
    });

    return result.slice(0, 4);
  }, [activeClass, sortedTeacherClasses, warningCount, regroupCount, selectedMode]);

  const scheduleSlots = useMemo(() => buildScheduleBoardSlots(items), [items]);

  const attentionItems = useMemo(
    () => sortedTeacherClasses.filter((item) => item.needReport).slice(0, 4),
    [sortedTeacherClasses],
  );

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Dashboard Guru"
          subtitle="Memuat dashboard guru dari data kelas real."
        />
        <LoadingState title="Memuat dashboard guru" />
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell>
        <Topbar
          title="Dashboard Guru"
          subtitle="Ringkasan operasional guru dari data kelas aktif."
        />
        <ErrorState
          title="Gagal memuat dashboard guru"
          description={error}
          onAction={() => void loadClasses()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Dashboard Guru"
        subtitle={`Halaman guru membaca profil login dan daftar kelas aktif. Source kelas: ${source}.`}
      />

      <div className="space-y-4">
        <section className="grid gap-4 xl:grid-cols-[1.18fr_0.82fr]">
          <PremiumCard className="overflow-hidden">
            <PremiumCardHeader
              eyebrow="Aksi Utama"
              title="Kelas Guru"
              description="Fokus utama guru adalah membuka kelas, mengisi laporan, lalu lanjut ke evaluasi."
              action={
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => void loadClasses()}
                  >
                    <RefreshCcw className="mr-2 h-4 w-4" />
                    Refresh
                  </Button>

                  {activeClass ? (
                    <Link href={`/guru/kelas/${activeClass.id}`}>
                      <Button>Masuk kelas aktif</Button>
                    </Link>
                  ) : (
                    <Link href="/guru/kelas">
                      <Button>Lihat kelas</Button>
                    </Link>
                  )}
                </div>
              }
            />
            <PremiumCardBody className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <SoftInfoCard
                  label="Guru"
                  value={displayTeacherName}
                  description={
                    profile?.teacherId
                      ? `ID: ${profile.teacherId}`
                      : "Role: eksekutor kelas"
                  }
                />
                <SoftInfoCard
                  label="Kelas aktif"
                  value={`${sortedTeacherClasses.length}`}
                  description="Jadwal / kelas yang terbaca"
                />
                <SoftInfoCard
                  label="Total siswa"
                  value={`${totalStudentsToday}`}
                  description="Akumulasi siswa aktif"
                />
              </div>

              <div className="space-y-3">
                {sortedTeacherClasses.length === 0 ? (
                  <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted-2)] p-5">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-white text-[var(--brand-primary-strong)] shadow-sm">
                        <User2 className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold text-[var(--foreground)]">
                          Belum ada kelas yang terhubung ke akun guru ini
                        </p>
                        <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                          {displayTeacherName !== "-"
                            ? `${displayTeacherName} sudah berhasil login, tetapi kelas aktif untuk akun ini belum terbaca di dashboard.`
                            : "Akun guru berhasil membuka dashboard, tetapi profil guru belum terbaca penuh."}
                        </p>
                        <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                          Biasanya ini berarti assignment siswa ke guru belum tersinkron ke layer kelas operasional.
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link href="/guru/kelas">
                            <Button variant="secondary">Buka halaman kelas</Button>
                          </Link>
                          <Button onClick={() => void loadClasses()}>
                            Refresh data
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  sortedTeacherClasses.map((cls) => (
                    <div
                      key={cls.id}
                      className={cn(
                        "rounded-[20px] border bg-white p-4 transition-all hover:shadow-[0_12px_24px_rgba(15,23,42,0.05)]",
                        cls.realTimeStatus === "ongoing"
                          ? "border-[rgba(16,185,129,0.22)] ring-1 ring-[rgba(16,185,129,0.08)]"
                          : cls.todayMatch
                            ? "border-[rgba(245,158,11,0.22)] ring-1 ring-[rgba(245,158,11,0.08)]"
                            : "border-[var(--border)]",
                      )}
                    >
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[12px] text-[var(--muted-foreground)]">
                              <Clock3 className="h-3.5 w-3.5" />
                              {cls.timeLabel}
                            </span>
                            <ClassStatusBadge status={cls.status} />
                            {cls.needReport ? (
                              <span className="inline-flex rounded-full bg-[rgba(37,134,154,0.08)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-primary-strong)]">
                                Perlu laporan
                              </span>
                            ) : null}
                          </div>

                          <h3 className="mt-2 text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                            {cls.name}
                          </h3>
                          <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                            {cls.teacher} • {cls.studentCount} siswa • {cls.program}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Link href={`/guru/kelas/${cls.id}`}>
                            <Button>Masuk kelas</Button>
                          </Link>
                          <Link href={`/guru/kelas/${cls.id}`}>
                            <Button variant="secondary">Isi laporan</Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <SectionEyebrow>Pilih jenis evaluasi</SectionEyebrow>
                    <span className="rounded-full bg-[rgba(37,134,154,0.08)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-primary-strong)]">
                      {getModeLabel(selectedMode)}
                    </span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
                    {modeOptions.map((mode) => {
                      const active = selectedMode === mode.key;

                      return (
                        <button
                          key={mode.key}
                          type="button"
                          onClick={() => setSelectedMode(mode.key)}
                          aria-pressed={active}
                          className={cn(
                            "flex items-center gap-3 rounded-[16px] border px-4 py-3 text-left transition-all",
                            active
                              ? "border-[rgba(37,134,154,0.42)] bg-[rgba(37,134,154,0.08)] text-[var(--brand-primary-strong)] shadow-[0_8px_18px_rgba(37,134,154,0.08)]"
                              : "border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] hover:bg-[var(--muted-2)]",
                          )}
                        >
                          <div
                            className={cn(
                              "flex h-9 w-9 items-center justify-center rounded-[12px] shadow-sm",
                              active
                                ? "bg-[var(--brand-primary-strong)] text-white"
                                : "bg-white text-[var(--foreground)]",
                            )}
                          >
                            {mode.icon}
                          </div>

                          <div className="min-w-0">
                            <span className="block text-[13px] font-medium">{mode.label}</span>
                            <span
                              className={cn(
                                "mt-0.5 block text-[11px]",
                                active
                                  ? "text-[var(--brand-primary-strong)]/80"
                                  : "text-[var(--muted-foreground)]",
                              )}
                            >
                              {mode.key === "tahsin"
                                ? "Fokus bacaan & tajwid"
                                : mode.key === "tahfizh"
                                  ? "Fokus setoran hafalan"
                                  : "Fokus pengulangan hafalan"}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <SectionEyebrow>Masuk area kerja</SectionEyebrow>
                    <span className="rounded-full bg-[var(--muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--muted-foreground)]">
                      Mode {getModeLabel(selectedMode)}
                    </span>
                  </div>

                  <div className="mt-3 rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted-2)] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          Siap bekerja
                        </p>
                        <h3 className="mt-1 text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
                          {activeClass ? activeClass.name : "Belum ada kelas aktif"}
                        </h3>
                        <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                          {activeClass
                            ? `${getModeDescription(selectedMode)} • ${activeClass.studentCount} siswa`
                            : "Buka daftar kelas guru terlebih dahulu."}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Link href="/guru/kelas">
                          <Button variant="secondary">Lihat kelas</Button>
                        </Link>

                        {activeClass ? (
                          <Link href={classHref}>
                            <Button>Mulai evaluasi</Button>
                          </Link>
                        ) : (
                          <Button disabled>Mulai evaluasi</Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard className="overflow-hidden">
            <PremiumCardHeader
              eyebrow="Quick Access"
              title="Modul guru"
              description="Akses cepat ke area yang paling sering dipakai guru."
            />
            <PremiumCardBody className="grid gap-3">
              <QuickModuleCard
                href="/guru/kelas"
                icon={<Users className="h-5 w-5" />}
                title="Kelas Saya"
                description="Daftar kelas yang diampu"
              />
              <QuickModuleCard
                href="/guru/jadwal"
                icon={<CalendarCheck2 className="h-5 w-5" />}
                title="Jadwal Mengajar"
                description="Cek jadwal guru"
              />
              <QuickModuleCard
                href={classHref}
                icon={<BookOpen className="h-5 w-5" />}
                title="Workflow Tahfizh"
                description="Masuk ke input kelas aktif"
              />
              <QuickModuleCard
                icon={<TimerReset className="h-5 w-5 text-amber-700" />}
                title="Reminder ritme kerja"
                description="Jaga laporan tetap on time"
              />
            </PremiumCardBody>
          </PremiumCard>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Kelas"
            value={String(items.length)}
            helper="Semua kelas guru"
            icon={<CalendarCheck2 className="h-5 w-5" />}
          />
          <KpiCard
            title="Kelas Sehat"
            value={String(healthyCount)}
            helper="Stabil"
            icon={<CheckCircle2 className="h-5 w-5" />}
            badge="Operasional"
            tone="success"
          />
          <KpiCard
            title="Warning"
            value={String(warningCount)}
            helper="Perlu dipantau"
            icon={<AlertTriangle className="h-5 w-5" />}
            badge="Operasional"
            tone="warning"
          />
          <KpiCard
            title="Regroup"
            value={String(regroupCount)}
            helper="Perlu tindak lanjut"
            icon={<Users className="h-5 w-5" />}
            badge="Struktur"
          />
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Today Focus"
              title="Ringkasan kelas mengajar"
              description="Ringkasan operasional yang perlu dipantau guru hari ini."
            />
            <PremiumCardBody className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted-2)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">Kelas fokus</p>
                <h3 className="mt-1.5 text-[15px] font-semibold">
                  {activeClass ? `${activeClass.name}` : "-"}
                </h3>
                <p className="mt-1.5 text-[12px] text-[var(--muted-foreground)]">
                  {activeClass
                    ? `${activeClass.timeLabel} • ${activeClass.studentCount} siswa`
                    : "Belum ada data"}
                </p>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted-2)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">Target hari ini</p>
                <h3 className="mt-1.5 text-[15px] font-semibold">Tahfizh + absensi</h3>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted-2)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">Kelas bermasalah</p>
                <h3 className="mt-1.5 text-[15px] font-semibold">
                  {warningCount + regroupCount}
                </h3>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <div className="grid gap-4 sm:grid-cols-2">
            <TrendCard
              title="Total siswa"
              value={String(totalStudentsToday)}
              change={`${items.length} kelas`}
              direction="up"
              helper="Akumulasi siswa aktif di kelas guru"
            />
            <TrendCard
              title="Kelas sehat"
              value={`${healthyCount}`}
              change={`${warningCount + regroupCount} perlu perhatian`}
              direction="up"
              helper="Kualitas kelas yang sedang ditangani"
            />
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Attention Needed"
              title="Perlu diselesaikan"
              description="Hanya kelas real yang memang butuh tindak lanjut."
            />
            <PremiumCardBody className="space-y-3">
              {attentionItems.length > 0 ? (
                attentionItems.map((item) => (
                  <AttentionCard
                    key={item.id}
                    id={item.id}
                    title={item.name}
                    schedule={item.timeLabel}
                    students={item.studentCount}
                  />
                ))
              ) : (
                <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                    <div>
                      <p className="text-[14px] font-medium text-[var(--foreground)]">
                        Tidak ada alert penting
                      </p>
                      <p className="text-[12px] text-[var(--muted-foreground)]">
                        Semua kelas guru masih on track.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>

          <ScheduleBoard
            title="Jadwal mengajar"
            description="Board jadwal diambil dari daftar kelas guru yang terbaca."
            slots={scheduleSlots}
          />
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="My Roster"
              title="Kelas prioritas hari ini"
              description="Ringkas dan fokus ke kelas yang paling dekat dengan workflow guru."
            />
            <PremiumCardBody className="space-y-3">
              {sortedTeacherClasses.length === 0 ? (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted-2)] p-5 text-[13px] text-[var(--muted-foreground)]">
                  Belum ada kelas guru yang tampil.
                </div>
              ) : (
                sortedTeacherClasses.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-[18px] border border-[var(--border)] bg-white p-4 transition-all hover:shadow-[0_12px_24px_rgba(15,23,42,0.05)] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold">{item.name}</p>
                      <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                        {item.timeLabel} • {item.program}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                        {item.studentCount} siswa
                      </div>
                      <div className="rounded-full bg-[var(--brand-primary-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--brand-primary-strong)]">
                        At risk {item.atRisk}
                      </div>
                      <div className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                        Unpaid {item.unpaid}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </PremiumCardBody>
          </PremiumCard>

          <ActivityTimeline title="Workflow kelas" items={timelineItems} />
        </section>
      </div>
    </DashboardShell>
  );
}