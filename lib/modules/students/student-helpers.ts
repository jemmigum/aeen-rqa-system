import type {
  InvoiceStatus,
  MurajaahStrengthLevel,
  StudentActionPriority,
  StudentBillingLabel,
  StudentBillingState,
  StudentOperationalSnapshot,
  StudentOperationalStatus,
  StudentRecord,
  StudentRiskLevel,
} from "@/types/student";
import { buildStudentHistorySummary } from "@/lib/modules/students/student-summary-helpers";

type AttendanceLogLike = {
  studentId: string;
  studentName?: string;
  sessionDate?: string;
  status?: string;
  learningStatus?: string;
};

type MurajaahLogLike = {
  studentId: string;
  studentName?: string;
  date?: string;
  durationMinutes?: number;
  quality?: string;
  page?: number | string;
  pageFrom?: number | string;
  pageTo?: number | string;
};

type InvoiceLike = {
  studentId?: string;
  studentName?: string;
  dueDate?: string;
  status?: string;
};

type PaymentLike = {
  studentId?: string;
  studentName?: string;
  paymentDate?: string;
};

type AttendanceSummaryLike = {
  attended: number;
  totalPackage: number;
  noShow: number;
  late?: number;
  absent?: number;
};

type BillingLike = {
  currentStatus: InvoiceStatus;
  nextDueDate: string;
  monthlyFee: string;
};

type TahfizhLike = {
  latest: string;
  quality: string;
  nextTarget: string;
  note: string;
};

type MurajaahLike = {
  pages: string;
  quality: string;
  note: string;
};

type SummaryBillingLabel = "Aktif" | "Hampir Habis" | "Expired" | "Belum";

function normalizeDateInput(value: string): Date | null {
  const trimmed = String(value || "").trim();
  if (!trimmed) return null;

  const direct = new Date(trimmed);
  if (!Number.isNaN(direct.getTime())) return direct;

  const monthMap: Record<string, number> = {
    januari: 0,
    februari: 1,
    maret: 2,
    april: 3,
    mei: 4,
    juni: 5,
    juli: 6,
    agustus: 7,
    september: 8,
    oktober: 9,
    november: 10,
    desember: 11,
  };

  const parts = trimmed.toLowerCase().split(" ");
  if (parts.length === 3) {
    const day = Number(parts[0]);
    const month = monthMap[parts[1]];
    const year = Number(parts[2]);

    if (!Number.isNaN(day) && month !== undefined && !Number.isNaN(year)) {
      return new Date(year, month, day);
    }
  }

  return null;
}

function diffInDays(targetDate: string, baseDate = new Date()): number {
  const parsed = normalizeDateInput(targetDate);
  if (!parsed) return 0;

  const ms =
    parsed.getTime() -
    new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate()).getTime();

  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function normalizeText(value: string) {
  return String(value || "").trim().toLowerCase();
}

function getStudentPressureLevel(
  score: number
): "Rendah" | "Sedang" | "Tinggi" {
  if (score >= 70) return "Tinggi";
  if (score >= 35) return "Sedang";
  return "Rendah";
}

function getStudentOperationalStatus(
  riskLevel: StudentRiskLevel
): StudentOperationalStatus {
  if (riskLevel === "Kritis") return "Kritis";
  if (riskLevel === "Tinggi") return "Perlu Tindakan";
  if (riskLevel === "Sedang") return "Pantau";
  return "Aman";
}

function getSafeAttendanceSummary(student: StudentRecord): AttendanceSummaryLike {
  const raw = (student as StudentRecord & {
    attendanceSummary?: Partial<AttendanceSummaryLike> | null;
  }).attendanceSummary;

  return {
    attended: Number(raw?.attended ?? 0),
    totalPackage: Number(raw?.totalPackage ?? 0),
    noShow: Number(raw?.noShow ?? 0),
    late: Number(raw?.late ?? 0),
    absent: Number(raw?.absent ?? 0),
  };
}

function getSafeBilling(student: StudentRecord): BillingLike {
  const raw = (student as StudentRecord & {
    billing?: Partial<BillingLike> | null;
  }).billing;

  const status = String(raw?.currentStatus || "").trim();
  const currentStatus: InvoiceStatus =
    status === "Paid" ||
    status === "Upcoming" ||
    status === "Overdue" ||
    status === "Unknown"
      ? status
      : "Unknown";

  return {
    currentStatus,
    nextDueDate: String(raw?.nextDueDate || "").trim(),
    monthlyFee: String(raw?.monthlyFee || "").trim(),
  };
}

function getSafeTahfizh(student: StudentRecord): TahfizhLike {
  const raw = (student as StudentRecord & {
    tahfizh?: Partial<TahfizhLike> | null;
  }).tahfizh;

  return {
    latest: String(raw?.latest || "").trim(),
    quality: String(raw?.quality || "").trim(),
    nextTarget: String(raw?.nextTarget || "").trim(),
    note: String(raw?.note || "").trim(),
  };
}

function getSafeMurajaah(student: StudentRecord): MurajaahLike {
  const raw = (student as StudentRecord & {
    murajaah?: Partial<MurajaahLike> | null;
  }).murajaah;

  return {
    pages: String(raw?.pages || "").trim(),
    quality: String(raw?.quality || "").trim(),
    note: String(raw?.note || "").trim(),
  };
}

function normalizeSummaryBillingLabel(value: unknown): SummaryBillingLabel {
  const label = String(value || "").trim();

  if (label === "Aktif") return "Aktif";
  if (label === "Hampir Habis") return "Hampir Habis";
  if (label === "Expired") return "Expired";
  return "Belum";
}

function toLegacyBillingLabel(label: SummaryBillingLabel): StudentBillingLabel {
  if (label === "Aktif") return "Aktif";
  if (label === "Belum") return "Belum";
  return "Tempo";
}

function toBillingState(label: SummaryBillingLabel): StudentBillingState {
  if (label === "Aktif") return "active";
  if (label === "Belum") return "belum";
  return "tempo";
}

export function getStudentRiskLevel(score: number): StudentRiskLevel {
  if (score >= 75) return "Kritis";
  if (score >= 50) return "Tinggi";
  if (score >= 25) return "Sedang";
  return "Rendah";
}

export function getStudentActionPriority(
  level: StudentRiskLevel
): StudentActionPriority {
  if (level === "Kritis") return "Tindakan Sekarang";
  if (level === "Tinggi") return "Hubungi Hari Ini";
  if (level === "Sedang") return "Follow-up";
  return "Pantau";
}

function resolveMurajaahStrength(totalMinutes: number): MurajaahStrengthLevel {
  if (totalMinutes <= 0) return "Belum Ada Data";
  if (totalMinutes >= 300) return "Mutqin";
  if (totalMinutes >= 120) return "Hampir Mutqin";
  if (totalMinutes >= 60) return "Lancar";
  return "Belum Lancar";
}

function getStudentPrimaryReason(params: {
  student: StudentRecord;
  attendanceRate: number;
  noShowCount: number;
  overdueInvoiceCount: number;
  unpaidInvoiceCount: number;
  murajaahStrength: MurajaahStrengthLevel;
  presentNoSetoranCount: number;
  billingStatusLabel: StudentBillingLabel;
}) {
  const murajaah = getSafeMurajaah(params.student);

  if (params.student.status === "Belum Hadir Pertama") {
    return "Belum hadir pada pertemuan awal";
  }

  if (params.billingStatusLabel === "Tempo" && params.overdueInvoiceCount > 0) {
    return "Tagihan sudah overdue";
  }

  if (params.noShowCount >= 2) {
    return "Riwayat tidak hadir sudah tinggi";
  }

  if (params.attendanceRate > 0 && params.attendanceRate < 60) {
    return "Kehadiran rendah";
  }

  if (params.presentNoSetoranCount >= 2) {
    return "Siswa sering hadir tanpa setoran";
  }

  if (
    params.murajaahStrength === "Belum Lancar" ||
    normalizeText(murajaah.quality) === "lemah"
  ) {
    return "Murajaah lemah dan perlu penguatan";
  }

  if (params.billingStatusLabel === "Tempo") {
    return "Tagihan mendekati atau belum dibayar";
  }

  if (params.billingStatusLabel === "Belum") {
    return "Belum ada pembayaran aktif";
  }

  if (params.student.status === "Warning") {
    return "Butuh perhatian dari data master";
  }

  return "Belajar berjalan cukup stabil";
}

export function getStudentRiskScore(params: {
  student: StudentRecord;
  attendanceRate: number;
  noShowCount: number;
  presentNoSetoranCount: number;
  unpaidInvoiceCount: number;
  overdueInvoiceCount: number;
  murajaahTotalMinutes: number;
  billingStatusLabel: StudentBillingLabel;
}): number {
  const { student } = params;
  const billing = getSafeBilling(student);
  const murajaah = getSafeMurajaah(student);
  const tahfizh = getSafeTahfizh(student);

  let score = 0;

  if (student.status === "Belum Hadir Pertama") score += 45;
  if (student.status === "Warning") score += 25;
  if (student.status === "Hold") score += 55;
  if (student.status === "Unknown") score += 8;

  if (params.billingStatusLabel === "Belum") {
    score += 18;
  }

  if (params.overdueInvoiceCount > 0) {
    score += Math.min(40, params.overdueInvoiceCount * 20);
  } else if (params.unpaidInvoiceCount > 0) {
    score += Math.min(20, params.unpaidInvoiceCount * 10);
  }

  if (billing.currentStatus === "Overdue") score += 20;
  if (billing.currentStatus === "Upcoming") score += 8;

  const dueInDays = diffInDays(billing.nextDueDate);
  if (billing.currentStatus !== "Paid" && dueInDays <= 0) score += 12;
  if (billing.currentStatus !== "Paid" && dueInDays <= 3) score += 8;

  if (params.noShowCount >= 3) score += 30;
  else if (params.noShowCount >= 2) score += 22;
  else if (params.noShowCount >= 1) score += 12;

  if (params.attendanceRate > 0 && params.attendanceRate < 50) score += 25;
  else if (params.attendanceRate > 0 && params.attendanceRate < 70) score += 15;

  if (params.presentNoSetoranCount >= 3) score += 16;
  else if (params.presentNoSetoranCount >= 1) score += 8;

  if (params.murajaahTotalMinutes <= 0) score += 10;
  else if (params.murajaahTotalMinutes < 60) score += 18;
  else if (params.murajaahTotalMinutes < 120) score += 8;

  const murajaahQuality = normalizeText(murajaah.quality);
  if (murajaahQuality.includes("lemah")) score += 12;
  else if (murajaahQuality.includes("cukup")) score += 5;

  const tahfizhQuality = normalizeText(tahfizh.quality);
  if (tahfizhQuality.includes("cukup")) score += 5;

  return Math.min(score, 100);
}

export function toStudentOperationalSnapshot(params: {
  student: StudentRecord;
  attendanceLogs?: AttendanceLogLike[];
  murajaahLogs?: MurajaahLogLike[];
  invoices?: InvoiceLike[];
  payments?: PaymentLike[];
}): StudentOperationalSnapshot {
  const attendanceSummary = getSafeAttendanceSummary(params.student);
  const billing = getSafeBilling(params.student);

  const summary = buildStudentHistorySummary({
    studentId: params.student.id,
    studentName: params.student.fullName,
    attendanceLogs: params.attendanceLogs || [],
    murajaahLogs: params.murajaahLogs || [],
    invoices: params.invoices || [],
    payments: params.payments || [],
    tahfizhLogs: [],
  });

  const summaryBillingLabel = normalizeSummaryBillingLabel(summary.billing.statusLabel);
  const billingStatusLabel = toLegacyBillingLabel(summaryBillingLabel);
  const billingStatusState = toBillingState(summaryBillingLabel);

  const attendanceRate =
    summary.attendance.totalLogs > 0
      ? summary.attendance.attendanceRate
      : attendanceSummary.totalPackage > 0
        ? Math.round(
            (attendanceSummary.attended / attendanceSummary.totalPackage) * 100
          )
        : 0;

  const noShowCount =
    summary.attendance.totalLogs > 0
      ? summary.attendance.noShowCount
      : attendanceSummary.noShow;

  const presentNoSetoranCount = summary.attendance.presentNoSetoranCount;
  const unpaidInvoiceCount = summary.billing.unpaidInvoices;
  const overdueInvoiceCount = summary.billing.overdueInvoices;
  const murajaahTotalMinutes = summary.murajaah.totalMinutes;
  const murajaahStrength = resolveMurajaahStrength(murajaahTotalMinutes);

  const riskScore = getStudentRiskScore({
    student: params.student,
    attendanceRate,
    noShowCount,
    presentNoSetoranCount,
    unpaidInvoiceCount,
    overdueInvoiceCount,
    murajaahTotalMinutes,
    billingStatusLabel,
  });

  const riskLevel = getStudentRiskLevel(riskScore);
  const actionPriority = getStudentActionPriority(riskLevel);

  const billingPressureScore =
    billingStatusLabel === "Tempo"
      ? overdueInvoiceCount > 0
        ? 90
        : 55
      : billingStatusLabel === "Belum"
        ? 45
        : 10;

  const attendancePressureScore =
    params.student.status === "Belum Hadir Pertama"
      ? 90
      : noShowCount >= 2
        ? 70
        : noShowCount >= 1 || (attendanceRate > 0 && attendanceRate < 70)
          ? 45
          : 10;

  const learningPressureScore =
    murajaahStrength === "Belum Lancar"
      ? 75
      : murajaahStrength === "Lancar"
        ? 40
        : murajaahStrength === "Belum Ada Data"
          ? 30
          : 15;

  return {
    record: {
      ...params.student,
      attendanceSummary: {
        totalPackage: attendanceSummary.totalPackage,
        attended: attendanceSummary.attended,
        noShow: attendanceSummary.noShow,
        remaining: Math.max(
          0,
          attendanceSummary.totalPackage - attendanceSummary.attended
        ),
      },
      billing: {
        currentStatus: billing.currentStatus,
        nextDueDate: billing.nextDueDate,
        monthlyFee: billing.monthlyFee,
      },
      tahfizh: getSafeTahfizh(params.student),
      murajaah: getSafeMurajaah(params.student),
    },
    riskScore,
    riskLevel,
    actionPriority,
    operationalStatus: getStudentOperationalStatus(riskLevel),
    primaryReason: getStudentPrimaryReason({
      student: params.student,
      attendanceRate,
      noShowCount,
      overdueInvoiceCount,
      unpaidInvoiceCount,
      murajaahStrength,
      presentNoSetoranCount,
      billingStatusLabel,
    }),
    billingPressure: getStudentPressureLevel(billingPressureScore),
    attendancePressure: getStudentPressureLevel(attendancePressureScore),
    learningPressure: getStudentPressureLevel(learningPressureScore),

    attendanceRate,
    attendanceLogCount: summary.attendance.totalLogs,
    attendedCount:
      summary.attendance.totalLogs > 0
        ? summary.attendance.attendedCount
        : attendanceSummary.attended,
    noShowCount,
    presentNoSetoranCount,

    unpaidInvoiceCount,
    overdueInvoiceCount,
    paymentCount: summary.billing.paymentCount,

    billingStatusState,
    billingStatusLabel,
    billingStatusHint: summary.billing.statusHint,

    murajaahLogCount: summary.murajaah.totalLogs,
    murajaahTotalMinutes,
    murajaahStrength,

    latestAttendanceDate: summary.attendance.lastSessionDate,
    latestMurajaahDate: summary.murajaah.lastMurajaahDate,
    latestPaymentDate: summary.billing.lastPaymentDate,
  };
}

export function buildStudentOperationalSnapshots(params: {
  students: StudentRecord[];
  attendanceLogs?: AttendanceLogLike[];
  murajaahLogs?: MurajaahLogLike[];
  invoices?: InvoiceLike[];
  payments?: PaymentLike[];
}): StudentOperationalSnapshot[] {
  return params.students
    .map((student) =>
      toStudentOperationalSnapshot({
        student,
        attendanceLogs: params.attendanceLogs || [],
        murajaahLogs: params.murajaahLogs || [],
        invoices: params.invoices || [],
        payments: params.payments || [],
      })
    )
    .sort((a, b) => b.riskScore - a.riskScore);
}