import type {
  GuruAttendanceStatus,
  GuruDashboardSummary,
  GuruKpiItem,
  GuruOpsItem,
  GuruQuickSessionOption,
  GuruScheduleItem,
  GuruScheduleStatus,
} from "@/types/guru-dashboard";

type BuildPersonalKpisArgs = {
  attendanceRate?: number;
  lateCount?: number;
  lateDelta?: string;
  onTimeReportRate?: number;
  ratingAverage?: number;
  ratingCount?: number;
};

type BuildOpsKpisArgs = {
  activeSessions?: number;
  studentsThisSession?: number;
  pendingEvaluations?: number;
  needFollowUp?: number;
};

type BuildQuickSessionOptionArgs = {
  id: string;
  classId: string;
  className: string;
  programName: string;
  teacherName: string;
  scheduleLabel: string;
  startTime: string;
  endTime: string;
  studentCount?: number;
  needsFollowUpCount?: number;
  needsEvaluationCount?: number;
};

type BuildScheduleItemArgs = {
  id: string;
  className: string;
  programName: string;
  scheduleLabel: string;
  startTime: string;
  endTime: string;
  studentCount?: number;
  roomLabel?: string;
  status?: GuruScheduleStatus;
  needsEvaluationCount?: number;
  followUpCount?: number;
};

export function clampPercentage(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function toSafeNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function formatPercent(value: number): string {
  return `${clampPercentage(value)}%`;
}

export function formatRating(value: number): string {
  return `${value.toFixed(1)}★`;
}

export function buildSparklineFromProgress(progress: number, base = 8): number[] {
  const safe = clampPercentage(progress);
  const step = Math.max(1, Math.round(safe / base));
  const values: number[] = [];
  let cursor = Math.max(4, safe - step * 4);

  for (let i = 0; i < 8; i += 1) {
    values.push(Math.max(0, cursor));
    cursor += step;
  }

  return values.map((item) => clampPercentage(item));
}

export function buildDescendingSparkline(start: number, end: number): number[] {
  const safeStart = toSafeNumber(start, 8);
  const safeEnd = toSafeNumber(end, 2);
  const steps = 8;
  const delta = (safeStart - safeEnd) / (steps - 1);

  return Array.from({ length: steps }, (_, index) => {
    const value = safeStart - delta * index;
    return Math.max(0, Math.round(value));
  });
}

export function calculateAttendanceRate(
  scheduledSessions: number,
  attendedSessions: number
): number {
  const scheduled = toSafeNumber(scheduledSessions);
  const attended = toSafeNumber(attendedSessions);

  if (scheduled <= 0) return 0;
  return clampPercentage((attended / scheduled) * 100);
}

export function calculateOnTimeReportRate(
  totalReports: number,
  onTimeReports: number
): number {
  const total = toSafeNumber(totalReports);
  const onTime = toSafeNumber(onTimeReports);

  if (total <= 0) return 0;
  return clampPercentage((onTime / total) * 100);
}

export function calculateAverageRating(
  totalRatingScore: number,
  totalRaters: number
): number {
  const score = toSafeNumber(totalRatingScore);
  const raters = toSafeNumber(totalRaters);

  if (raters <= 0) return 0;
  const avg = score / raters;
  return Math.max(0, Math.min(5, Number(avg.toFixed(1))));
}

export function normalizeAttendanceStatus(
  status: string | null | undefined
): GuruAttendanceStatus {
  switch ((status ?? "").toLowerCase()) {
    case "hadir":
    case "present":
    case "attended":
      return "hadir";
    case "terlambat":
    case "late":
      return "terlambat";
    case "izin":
    case "excused":
      return "izin";
    case "no-show":
    case "noshow":
    case "absent":
      return "no-show";
    case "digantikan":
    case "substitute":
    case "replaced":
      return "digantikan";
    default:
      return "hadir";
  }
}

export function normalizeScheduleStatus(
  status: string | null | undefined
): GuruScheduleStatus {
  switch ((status ?? "").toLowerCase()) {
    case "ongoing":
    case "sedang berjalan":
      return "ongoing";
    case "completed":
    case "selesai":
      return "completed";
    case "rescheduled":
    case "reschedule":
      return "rescheduled";
    case "need-report":
    case "butuh laporan":
      return "need-report";
    case "soon":
    case "segera":
    default:
      return "soon";
  }
}

export function buildPersonalKpis({
  attendanceRate = 96,
  lateCount = 2,
  lateDelta = "-1 sesi",
  onTimeReportRate = 93,
  ratingAverage = 4.8,
  ratingCount = 127,
}: BuildPersonalKpisArgs = {}): GuruKpiItem[] {
  return [
    {
      id: "attendance-rate",
      title: "Kehadiran guru",
      value: formatPercent(attendanceRate),
      helper: `${attendanceRate}% kehadiran dari sesi yang seharusnya`,
      progress: clampPercentage(attendanceRate),
      delta: "+2.1%",
      tone: "success",
      sparkline: buildSparklineFromProgress(attendanceRate),
    },
    {
      id: "late-count",
      title: "Terlambat",
      value: `${lateCount} sesi`,
      helper: "Jumlah sesi terlambat bulan ini",
      progress: clampPercentage(100 - lateCount * 8),
      delta: lateDelta,
      tone: "warning",
      sparkline: buildDescendingSparkline(Math.max(8, lateCount + 5), lateCount),
    },
    {
      id: "report-rate",
      title: "Laporan tepat waktu",
      value: formatPercent(onTimeReportRate),
      helper: "Persentase laporan yang masuk tepat waktu",
      progress: clampPercentage(onTimeReportRate),
      delta: "+4.0%",
      tone: "info",
      sparkline: buildSparklineFromProgress(onTimeReportRate),
    },
    {
      id: "student-rating",
      title: "Rating siswa",
      value: formatRating(ratingAverage),
      helper: `${ratingCount} penilaian siswa bulan ini`,
      progress: clampPercentage((ratingAverage / 5) * 100),
      delta: "+0.2",
      tone: "primary",
      sparkline: [4.2, 4.3, 4.4, 4.5, 4.5, 4.6, 4.7, ratingAverage],
    },
  ];
}

export function buildOpsKpis({
  activeSessions = 3,
  studentsThisSession = 27,
  pendingEvaluations = 5,
  needFollowUp = 6,
}: BuildOpsKpisArgs = {}): GuruOpsItem[] {
  return [
    {
      id: "active-sessions",
      title: "Sesi aktif",
      value: `${activeSessions}`,
      helper: "Jumlah sesi yang jadi fokus hari ini",
      tone: "info",
      sparkline: [1, 2, 2, 3, 2, 3, activeSessions, activeSessions],
    },
    {
      id: "students-this-session",
      title: "Siswa sesi ini",
      value: `${studentsThisSession}`,
      helper: "Total roster dari sesi terdekat",
      tone: "success",
      sparkline: [15, 18, 18, 21, 22, 24, 25, studentsThisSession],
    },
    {
      id: "pending-evaluations",
      title: "Belum dinilai",
      value: `${pendingEvaluations}`,
      helper: "Perlu diinput setelah sesi berjalan",
      tone: "warning",
      sparkline: buildDescendingSparkline(
        Math.max(pendingEvaluations + 4, 8),
        pendingEvaluations
      ),
    },
    {
      id: "need-followup",
      title: "Perlu follow-up",
      value: `${needFollowUp}`,
      helper: "Butuh murajaah tambahan atau reminder",
      tone: "danger",
      sparkline: [3, 4, 4, 5, 5, 5, 6, needFollowUp],
    },
  ];
}

export function buildQuickSessionOption(
  args: BuildQuickSessionOptionArgs
): GuruQuickSessionOption {
  return {
    id: args.id,
    classId: args.classId,
    className: args.className,
    programName: args.programName,
    teacherName: args.teacherName,
    scheduleLabel: args.scheduleLabel,
    startTime: args.startTime,
    endTime: args.endTime,
    studentCount: toSafeNumber(args.studentCount),
    needsFollowUpCount: toSafeNumber(args.needsFollowUpCount),
    needsEvaluationCount: toSafeNumber(args.needsEvaluationCount),
  };
}

export function buildScheduleItem(args: BuildScheduleItemArgs): GuruScheduleItem {
  return {
    id: args.id,
    className: args.className,
    programName: args.programName,
    scheduleLabel: args.scheduleLabel,
    startTime: args.startTime,
    endTime: args.endTime,
    studentCount: toSafeNumber(args.studentCount),
    roomLabel: args.roomLabel ?? "Zoom",
    status: normalizeScheduleStatus(args.status),
    needsEvaluationCount: toSafeNumber(args.needsEvaluationCount),
    followUpCount: toSafeNumber(args.followUpCount),
  };
}

export function countStudentsFromQuickSessions(
  sessions: GuruQuickSessionOption[]
): number {
  return sessions.reduce((sum, item) => sum + toSafeNumber(item.studentCount), 0);
}

export function countPendingEvaluationsFromQuickSessions(
  sessions: GuruQuickSessionOption[]
): number {
  return sessions.reduce(
    (sum, item) => sum + toSafeNumber(item.needsEvaluationCount),
    0
  );
}

export function countFollowUpsFromQuickSessions(
  sessions: GuruQuickSessionOption[]
): number {
  return sessions.reduce(
    (sum, item) => sum + toSafeNumber(item.needsFollowUpCount),
    0
  );
}

export function buildGuruDashboardSummary(args: {
  teacherName: string;
  headline?: string;
  quickSessionOptions: GuruQuickSessionOption[];
  todaySchedule: GuruScheduleItem[];
  upcomingSchedule: GuruScheduleItem[];
  personalKpis?: GuruKpiItem[];
  opsKpis?: GuruOpsItem[];
}): GuruDashboardSummary {
  return {
    teacherName: args.teacherName,
    headline:
      args.headline ??
      "Flow dashboard guru diubah: form evaluasi paling atas, KPI personal di bawahnya, lalu operasional sesi dan jadwal ringkas.",
    quickSessionOptions: args.quickSessionOptions,
    personalKpis: args.personalKpis ?? buildPersonalKpis(),
    opsKpis:
      args.opsKpis ??
      buildOpsKpis({
        activeSessions: args.quickSessionOptions.length,
        studentsThisSession: countStudentsFromQuickSessions(args.quickSessionOptions),
        pendingEvaluations:
          countPendingEvaluationsFromQuickSessions(args.quickSessionOptions),
        needFollowUp: countFollowUpsFromQuickSessions(args.quickSessionOptions),
      }),
    todaySchedule: args.todaySchedule,
    upcomingSchedule: args.upcomingSchedule,
  };
}