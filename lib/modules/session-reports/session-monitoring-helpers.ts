import type {
  ReportingAlertItem,
  SessionMonitoringDashboardPayload,
  SessionMonitoringRow,
  SessionMonitoringSummary,
  SessionOperationalHealth,
  TeacherMonitoringRow,
} from "@/types/session-monitoring";
import type {
  SessionReportBundle,
  SessionReportRecord,
  TeacherReportingStat,
} from "@/types/session-report";

function severityRank(value: ReportingAlertItem["severity"]) {
  if (value === "danger") return 3;
  if (value === "warning") return 2;
  return 1;
}

export function resolveSessionHealth(params: {
  report: SessionReportRecord;
}): {
  healthLevel: SessionOperationalHealth;
  primaryReason: string;
} {
  const absentRate =
    params.report.totalStudentsPlanned > 0
      ? Math.round(
          (params.report.totalStudentsAbsent / params.report.totalStudentsPlanned) * 100
        )
      : 0;

  const noSetoranRate =
    params.report.totalStudentsPresent > 0
      ? Math.round(
          (params.report.totalPresentNoSetoran / params.report.totalStudentsPresent) * 100
        )
      : 0;

  if (params.report.reportDisciplineStatus === "missing") {
    return {
      healthLevel: "Kritis",
      primaryReason: "Laporan sesi belum masuk",
    };
  }

  if (params.report.reportDisciplineStatus === "late") {
    return {
      healthLevel: "Perlu Perhatian",
      primaryReason: "Guru terlambat submit laporan",
    };
  }

  if (absentRate >= 40) {
    return {
      healthLevel: "Kritis",
      primaryReason: "Angka ketidakhadiran tinggi",
    };
  }

  if (noSetoranRate >= 35) {
    return {
      healthLevel: "Perlu Perhatian",
      primaryReason: "Banyak siswa hadir tanpa setoran",
    };
  }

  if (!params.report.honorEligible) {
    return {
      healthLevel: "Perlu Perhatian",
      primaryReason: "Honor sesi belum eligible",
    };
  }

  return {
    healthLevel: "Sehat",
    primaryReason: "Sesi berjalan normal",
  };
}

export function mapSessionMonitoringRows(
  reports: SessionReportRecord[]
): SessionMonitoringRow[] {
  return reports.map((report) => {
    const derived = resolveSessionHealth({ report });

    return {
      id: report.id,
      classId: report.classId,
      className: report.className,
      teacherId: report.teacherId,
      teacherName: report.teacherName,
      scheduledDate: report.scheduledDate,
      scheduledDay: report.scheduledDay,
      scheduledTime: report.scheduledTime,
      reportStatus: report.reportStatus,
      reportDisciplineStatus: report.reportDisciplineStatus,
      teacherTeachingStatus: report.teacherTeachingStatus,
      totalStudentsPlanned: report.totalStudentsPlanned,
      totalStudentsReported: report.totalStudentsReported,
      totalStudentsPresent: report.totalStudentsPresent,
      totalStudentsAbsent: report.totalStudentsAbsent,
      totalPresentNoSetoran: report.totalPresentNoSetoran,
      honorEligible: report.honorEligible,
      honorUnitCount: report.honorUnitCount,
      healthLevel: derived.healthLevel,
      primaryReason: derived.primaryReason,
    };
  });
}

export function mapTeacherMonitoringRows(
  stats: TeacherReportingStat[]
): TeacherMonitoringRow[] {
  return stats.map((item) => {
    let healthLevel: SessionOperationalHealth = "Sehat";
    let primaryReason = "Kedisiplinan laporan baik";

    if (item.totalReportsMissing > 0) {
      healthLevel = "Kritis";
      primaryReason = "Masih ada sesi yang belum dilaporkan";
    } else if (item.totalReportsLate > 0 || item.onTimeRate < 80) {
      healthLevel = "Perlu Perhatian";
      primaryReason = "Kedisiplinan submit laporan perlu ditingkatkan";
    } else if (item.totalHonorPendingSessions > 0) {
      healthLevel = "Perlu Perhatian";
      primaryReason = "Masih ada honor sesi yang pending";
    }

    return {
      ...item,
      healthLevel,
      primaryReason,
    };
  });
}

export function buildMonitoringSummary(
  reports: SessionReportRecord[]
): SessionMonitoringSummary {
  return {
    totalSessions: reports.length,
    submittedSessions: reports.filter((item) => item.reportStatus === "submitted").length,
    onTimeSessions: reports.filter(
      (item) => item.reportDisciplineStatus === "on_time"
    ).length,
    lateSessions: reports.filter((item) => item.reportDisciplineStatus === "late").length,
    missingSessions: reports.filter(
      (item) => item.reportDisciplineStatus === "missing"
    ).length,
    honorEligibleSessions: reports.filter((item) => item.honorEligible).length,
    honorPendingSessions: reports.filter((item) => !item.honorEligible).length,
    totalPresentStudents: reports.reduce(
      (acc, item) => acc + item.totalStudentsPresent,
      0
    ),
    totalAbsentStudents: reports.reduce(
      (acc, item) => acc + item.totalStudentsAbsent,
      0
    ),
    totalPresentNoSetoran: reports.reduce(
      (acc, item) => acc + item.totalPresentNoSetoran,
      0
    ),
  };
}

export function buildReportingAlerts(
  reports: SessionReportRecord[],
  teachers: TeacherReportingStat[]
): ReportingAlertItem[] {
  const now = new Date().toISOString();
  const items: ReportingAlertItem[] = [];

  reports.forEach((report) => {
    const absentRate =
      report.totalStudentsPlanned > 0
        ? Math.round((report.totalStudentsAbsent / report.totalStudentsPlanned) * 100)
        : 0;

    const noSetoranRate =
      report.totalStudentsPresent > 0
        ? Math.round(
            (report.totalPresentNoSetoran / report.totalStudentsPresent) * 100
          )
        : 0;

    if (report.reportDisciplineStatus === "late") {
      items.push({
        id: `late-${report.id}`,
        type: "late_report",
        severity: "warning",
        title: "Laporan sesi terlambat",
        description: `${report.teacherName} terlambat submit laporan untuk ${report.className}.`,
        sessionReportId: report.id,
        teacherId: report.teacherId,
        classId: report.classId,
        createdAt: now,
      });
    }

    if (report.reportDisciplineStatus === "missing") {
      items.push({
        id: `missing-${report.id}`,
        type: "missing_report",
        severity: "danger",
        title: "Laporan sesi belum masuk",
        description: `Sesi ${report.className} belum memiliki laporan yang valid.`,
        sessionReportId: report.id,
        teacherId: report.teacherId,
        classId: report.classId,
        createdAt: now,
      });
    }

    if (absentRate >= 40) {
      items.push({
        id: `absent-${report.id}`,
        type: "high_absent",
        severity: "danger",
        title: "Ketidakhadiran tinggi",
        description: `${report.className} memiliki absent rate ${absentRate}%.`,
        sessionReportId: report.id,
        teacherId: report.teacherId,
        classId: report.classId,
        createdAt: now,
      });
    }

    if (noSetoranRate >= 35) {
      items.push({
        id: `nosetoran-${report.id}`,
        type: "high_no_setoran",
        severity: "warning",
        title: "Present no setoran tinggi",
        description: `${report.className} memiliki siswa hadir tanpa setoran ${noSetoranRate}%.`,
        sessionReportId: report.id,
        teacherId: report.teacherId,
        classId: report.classId,
        createdAt: now,
      });
    }

    if (!report.honorEligible) {
      items.push({
        id: `honor-${report.id}`,
        type: "honor_pending",
        severity: "warning",
        title: "Honor sesi pending",
        description: `Honor untuk ${report.className} belum eligible.`,
        sessionReportId: report.id,
        teacherId: report.teacherId,
        classId: report.classId,
        createdAt: now,
      });
    }
  });

  teachers.forEach((teacher) => {
    if (teacher.totalReportsMissing > 0) {
      items.push({
        id: `teacher-missing-${teacher.teacherId}`,
        type: "missing_report",
        severity: "danger",
        title: "Guru punya laporan yang belum masuk",
        description: `${teacher.teacherName} masih memiliki ${teacher.totalReportsMissing} laporan missing.`,
        teacherId: teacher.teacherId,
        createdAt: now,
      });
    }

    if (teacher.totalHonorPendingSessions > 0) {
      items.push({
        id: `teacher-honor-pending-${teacher.teacherId}`,
        type: "honor_pending",
        severity: "warning",
        title: "Masih ada honor pending per guru",
        description: `${teacher.teacherName} memiliki ${teacher.totalHonorPendingSessions} sesi honor pending.`,
        teacherId: teacher.teacherId,
        createdAt: now,
      });
    }
  });

  return items.sort((a, b) => {
    const severityDiff = severityRank(b.severity) - severityRank(a.severity);
    if (severityDiff !== 0) return severityDiff;

    return a.title.localeCompare(b.title, "id");
  });
}

export function buildSessionMonitoringDashboard(params: {
  reports: SessionReportRecord[];
  teachers: TeacherReportingStat[];
}): SessionMonitoringDashboardPayload {
  return {
    summary: buildMonitoringSummary(params.reports),
    sessions: mapSessionMonitoringRows(params.reports),
    teachers: mapTeacherMonitoringRows(params.teachers),
    alerts: buildReportingAlerts(params.reports, params.teachers),
  };
}

export function buildSessionDetailDerived(bundle: SessionReportBundle) {
  const report = bundle.report;

  const absentRate =
    report.totalStudentsPlanned > 0
      ? Math.round((report.totalStudentsAbsent / report.totalStudentsPlanned) * 100)
      : 0;

  const reportedRate =
    report.totalStudentsPlanned > 0
      ? Math.round((report.totalStudentsReported / report.totalStudentsPlanned) * 100)
      : 0;

  const noSetoranRate =
    report.totalStudentsPresent > 0
      ? Math.round((report.totalPresentNoSetoran / report.totalStudentsPresent) * 100)
      : 0;

  const resolved = resolveSessionHealth({ report });

  return {
    absentRate,
    reportedRate,
    noSetoranRate,
    healthLevel: resolved.healthLevel,
    primaryReason: resolved.primaryReason,
  };
}