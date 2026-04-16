import type {
  ClassMergeDecision,
  DecisionOverview,
  DecisionPriority,
  StudentAtRiskDecision,
  TeacherReviewDecision,
} from "@/types/decision";

function toNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toLowerText(value: unknown) {
  return String(value || "").trim().toLowerCase();
}

export function priorityRank(priority: DecisionPriority) {
  if (priority === "critical") return 4;
  if (priority === "high") return 3;
  if (priority === "medium") return 2;
  return 1;
}

export function sortByPriority<T extends { priority: DecisionPriority }>(items: T[]) {
  return [...items].sort((a, b) => {
    const diff = priorityRank(b.priority) - priorityRank(a.priority);
    if (diff !== 0) return diff;
    return JSON.stringify(a).localeCompare(JSON.stringify(b), "id");
  });
}

export function decideStudentPriority(params: {
  riskLevel: string;
  overdueInvoiceCount: number;
  criticalReminderCount: number;
  outstandingAmount: number;
}) {
  const { riskLevel, overdueInvoiceCount, criticalReminderCount, outstandingAmount } = params;

  if (
    toLowerText(riskLevel).includes("kritis") ||
    overdueInvoiceCount >= 2 ||
    criticalReminderCount >= 2 ||
    outstandingAmount >= 1000000
  ) {
    return "critical" as const;
  }

  if (
    toLowerText(riskLevel).includes("tinggi") ||
    overdueInvoiceCount >= 1 ||
    criticalReminderCount >= 1 ||
    outstandingAmount >= 400000
  ) {
    return "high" as const;
  }

  if (outstandingAmount > 0) {
    return "medium" as const;
  }

  return "low" as const;
}

export function buildStudentReason(params: {
  riskLevel: string;
  overdueInvoiceCount: number;
  criticalReminderCount: number;
  outstandingAmount: number;
}) {
  const parts: string[] = [];

  if (params.riskLevel) {
    parts.push(`risk ${params.riskLevel}`);
  }
  if (params.overdueInvoiceCount > 0) {
    parts.push(`${params.overdueInvoiceCount} invoice overdue`);
  }
  if (params.criticalReminderCount > 0) {
    parts.push(`${params.criticalReminderCount} reminder critical`);
  }
  if (params.outstandingAmount > 0) {
    parts.push(`outstanding Rp${Math.round(params.outstandingAmount).toLocaleString("id-ID")}`);
  }

  return parts.length > 0 ? parts.join(" • ") : "perlu perhatian operasional";
}

export function buildStudentRecommendation(priority: DecisionPriority) {
  if (priority === "critical") {
    return "Hubungi orang tua hari ini, cek status pembayaran, dan pastikan siswa kembali aktif.";
  }
  if (priority === "high") {
    return "Masukkan ke follow-up prioritas dan cek progres belajar minggu ini.";
  }
  if (priority === "medium") {
    return "Pantau 2–3 hari ke depan dan pastikan reminder tersampaikan.";
  }
  return "Tetap monitor berkala.";
}

export function shouldClassMerge(params: {
  activeStudentCount: number;
  recentSessionCount: number;
  attendanceRate: number;
}) {
  return (
    params.activeStudentCount > 0 &&
    params.activeStudentCount <= 3 &&
    (params.recentSessionCount <= 4 || params.attendanceRate < 65)
  );
}

export function decideClassPriority(params: {
  activeStudentCount: number;
  recentSessionCount: number;
  attendanceRate: number;
}) {
  if (
    params.activeStudentCount <= 2 &&
    (params.recentSessionCount <= 2 || params.attendanceRate < 50)
  ) {
    return "critical" as const;
  }

  if (
    params.activeStudentCount <= 3 &&
    (params.recentSessionCount <= 4 || params.attendanceRate < 65)
  ) {
    return "high" as const;
  }

  return "medium" as const;
}

export function buildClassReason(params: {
  activeStudentCount: number;
  recentSessionCount: number;
  attendanceRate: number;
}) {
  return `${params.activeStudentCount} siswa aktif • ${params.recentSessionCount} sesi terbaru • attendance ${params.attendanceRate}%`;
}

export function buildClassRecommendation(priority: DecisionPriority) {
  if (priority === "critical") {
    return "Evaluasi merge kelas sekarang agar biaya guru dan operasional lebih efisien.";
  }
  if (priority === "high") {
    return "Pertimbangkan gabung kelas atau ubah jadwal agar utilisasi lebih baik.";
  }
  return "Monitor utilisasi kelas minggu ini.";
}

export function decideTeacherPriority(params: {
  lateReportCount: number;
  missingReportCount: number;
  highAbsentAlertCount: number;
  highNoSetoranAlertCount: number;
}) {
  const weightedScore =
    params.lateReportCount +
    params.missingReportCount * 2 +
    params.highAbsentAlertCount +
    params.highNoSetoranAlertCount;

  if (params.missingReportCount >= 3 || weightedScore >= 6) {
    return "critical" as const;
  }
  if (params.missingReportCount >= 1 || weightedScore >= 3) {
    return "high" as const;
  }
  if (weightedScore > 0) {
    return "medium" as const;
  }
  return "low" as const;
}

export function buildTeacherReason(params: {
  lateReportCount: number;
  missingReportCount: number;
  highAbsentAlertCount: number;
  highNoSetoranAlertCount: number;
}) {
  const parts: string[] = [];
  if (params.lateReportCount > 0) {
    parts.push(`${params.lateReportCount} late report`);
  }
  if (params.missingReportCount > 0) {
    parts.push(`${params.missingReportCount} missing report`);
  }
  if (params.highAbsentAlertCount > 0) {
    parts.push(`${params.highAbsentAlertCount} alert absent`);
  }
  if (params.highNoSetoranAlertCount > 0) {
    parts.push(`${params.highNoSetoranAlertCount} alert no setoran`);
  }
  return parts.length > 0 ? parts.join(" • ") : "tidak ada alert besar";
}

export function buildTeacherRecommendation(priority: DecisionPriority) {
  if (priority === "critical") {
    return "Lakukan evaluasi guru segera dan cek apakah perlu pendampingan atau redistribusi kelas.";
  }
  if (priority === "high") {
    return "Review performa guru minggu ini dan pastikan pelaporan kembali rapi.";
  }
  if (priority === "medium") {
    return "Pantau konsistensi pelaporan dan kehadiran sesi.";
  }
  return "Tidak ada tindakan khusus, cukup monitor.";
}

export function buildDecisionOverview(params: {
  studentsAtRisk: StudentAtRiskDecision[];
  classesToMerge: ClassMergeDecision[];
  teachersToReview: TeacherReviewDecision[];
}): DecisionOverview {
  return {
    totalStudentsAtRisk: params.studentsAtRisk.length,
    totalClassesToMerge: params.classesToMerge.length,
    totalTeachersToReview: params.teachersToReview.length,
    criticalStudentCount: params.studentsAtRisk.filter((item) => item.priority === "critical").length,
    criticalClassCount: params.classesToMerge.filter((item) => item.priority === "critical").length,
    criticalTeacherCount: params.teachersToReview.filter((item) => item.priority === "critical").length,
    totalOutstandingAmountAtRisk: params.studentsAtRisk.reduce(
      (total, item) => total + toNumber(item.outstandingAmount),
      0
    ),
  };
}