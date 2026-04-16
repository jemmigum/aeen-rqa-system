import type {
  ReportDisciplineStatus,
  SessionReportBundle,
  SessionReportRecord,
  SessionStudentReportRecord,
} from "@/types/session-report";

function diffHours(laterIso: string, earlierIso: string) {
  const later = new Date(laterIso).getTime();
  const earlier = new Date(earlierIso).getTime();

  if (Number.isNaN(later) || Number.isNaN(earlier)) {
    return 0;
  }

  return Math.max(0, Math.round((later - earlier) / (1000 * 60 * 60)));
}

export function buildReportDeadline(scheduledEndAt: string) {
  const base = new Date(scheduledEndAt);
  if (Number.isNaN(base.getTime())) {
    return "";
  }

  const deadline = new Date(base.getTime() + 24 * 60 * 60 * 1000);
  return deadline.toISOString();
}

export function resolveReportDiscipline(params: {
  scheduledEndAt: string;
  reportSubmittedAt: string;
}): {
  reportDeadlineAt: string;
  reportDisciplineStatus: ReportDisciplineStatus;
  reportDelayHours: number;
} {
  const reportDeadlineAt = buildReportDeadline(params.scheduledEndAt);

  if (!reportDeadlineAt || !params.reportSubmittedAt) {
    return {
      reportDeadlineAt,
      reportDisciplineStatus: "missing",
      reportDelayHours: 0,
    };
  }

  const submitted = new Date(params.reportSubmittedAt).getTime();
  const deadline = new Date(reportDeadlineAt).getTime();

  if (Number.isNaN(submitted) || Number.isNaN(deadline)) {
    return {
      reportDeadlineAt,
      reportDisciplineStatus: "missing",
      reportDelayHours: 0,
    };
  }

  if (submitted <= deadline) {
    return {
      reportDeadlineAt,
      reportDisciplineStatus: "on_time",
      reportDelayHours: diffHours(params.reportSubmittedAt, params.scheduledEndAt),
    };
  }

  return {
    reportDeadlineAt,
    reportDisciplineStatus: "late",
    reportDelayHours: diffHours(params.reportSubmittedAt, params.scheduledEndAt),
  };
}

export function summarizeSessionStudents(students: SessionStudentReportRecord[]) {
  const totalStudentsReported = students.length;
  const totalStudentsPresent = students.filter(
    (item) =>
      item.attendanceStatus === "present" || item.attendanceStatus === "late_join"
  ).length;
  const totalStudentsAbsent = students.filter(
    (item) =>
      item.attendanceStatus === "absent_excused" ||
      item.attendanceStatus === "absent_unexcused"
  ).length;
  const totalPresentNoSetoran = students.filter(
    (item) => item.presentButNoSetoran
  ).length;

  return {
    totalStudentsReported,
    totalStudentsPresent,
    totalStudentsAbsent,
    totalPresentNoSetoran,
  };
}

export function normalizeSessionStudents(
  students: SessionStudentReportRecord[]
): SessionStudentReportRecord[] {
  const now = new Date().toISOString();

  return students.map((item) => {
    const attendanceStatus =
      item.attendanceStatus ||
      (item.learningStatus === "absent" ? "absent_unexcused" : "present");

    const presentButNoSetoran =
      item.presentButNoSetoran ||
      item.learningStatus === "present_no_setoran";

    return {
      ...item,
      attendanceStatus,
      learningStatus:
        item.learningStatus ||
        (presentButNoSetoran ? "present_no_setoran" : "reported"),
      tahfizhFilled: Boolean(item.tahfizhFilled),
      tahsinFilled: Boolean(item.tahsinFilled),
      murajaahFilled: Boolean(item.murajaahFilled),
      murajaahEntries: item.murajaahEntries || [],
      presentButNoSetoran,
      createdAt: item.createdAt || now,
      updatedAt: now,
    };
  });
}

export function buildSessionReportRecord(params: {
  report: Omit<
    SessionReportRecord,
    | "reportDeadlineAt"
    | "reportDisciplineStatus"
    | "reportDelayHours"
    | "totalStudentsReported"
    | "totalStudentsPresent"
    | "totalStudentsAbsent"
    | "totalPresentNoSetoran"
    | "honorEligible"
    | "honorUnitCount"
    | "createdAt"
    | "updatedAt"
  >;
  students: SessionStudentReportRecord[];
}): SessionReportBundle {
  const now = new Date().toISOString();
  const students = normalizeSessionStudents(params.students);

  const discipline = resolveReportDiscipline({
    scheduledEndAt: params.report.scheduledEndAt,
    reportSubmittedAt: params.report.reportSubmittedAt,
  });

  const summary = summarizeSessionStudents(students);

  const report: SessionReportRecord = {
    ...params.report,
    reportDeadlineAt: discipline.reportDeadlineAt,
    reportDisciplineStatus: discipline.reportDisciplineStatus,
    reportDelayHours: discipline.reportDelayHours,
    totalStudentsReported: summary.totalStudentsReported,
    totalStudentsPresent: summary.totalStudentsPresent,
    totalStudentsAbsent: summary.totalStudentsAbsent,
    totalPresentNoSetoran: summary.totalPresentNoSetoran,
    honorEligible: params.report.reportStatus === "submitted",
    honorUnitCount: params.report.reportStatus === "submitted" ? 1 : 0,
    createdAt: now,
    updatedAt: now,
  };

  return {
    report,
    students,
  };
}

export function buildAttendanceLogFromSession(params: {
  report: SessionReportRecord;
  student: SessionStudentReportRecord;
}) {
  return {
    id: `${params.report.id}__${params.student.studentId}`,
    sessionReportId: params.report.id,
    classId: params.report.classId,
    className: params.report.className,
    teacherId: params.report.teacherId,
    teacherName: params.report.teacherName,
    studentId: params.student.studentId,
    studentName: params.student.studentName,
    sessionDate: params.report.scheduledDate,
    sessionStartAt: params.report.scheduledStartAt,
    sessionEndAt: params.report.scheduledEndAt,
    status: params.student.attendanceStatus,
    learningStatus: params.student.learningStatus,
    presentButNoSetoran: params.student.presentButNoSetoran,
    absenceReason: params.student.absenceReason || "",
    note: params.student.note || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function buildTeacherTeachingLogFromSession(report: SessionReportRecord) {
  return {
    id: report.id,
    sessionReportId: report.id,
    teacherId: report.teacherId,
    teacherName: report.teacherName,
    classId: report.classId,
    className: report.className,
    scheduledDate: report.scheduledDate,
    scheduledDay: report.scheduledDay,
    scheduledTime: report.scheduledTime,
    scheduledStartAt: report.scheduledStartAt,
    scheduledEndAt: report.scheduledEndAt,
    reportSubmittedAt: report.reportSubmittedAt,
    reportDisciplineStatus: report.reportDisciplineStatus,
    reportDelayHours: report.reportDelayHours,
    teacherTeachingStatus: report.teacherTeachingStatus,
    honorEligible: report.honorEligible,
    honorUnitCount: report.honorUnitCount,
    totalStudentsPresent: report.totalStudentsPresent,
    totalStudentsAbsent: report.totalStudentsAbsent,
    totalPresentNoSetoran: report.totalPresentNoSetoran,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function buildTahfizhLogsFromSession(params: {
  report: SessionReportRecord;
  students: SessionStudentReportRecord[];
}) {
  return params.students
    .filter((item) => item.tahfizhFilled && item.tahfizh)
    .map((item) => ({
      id: `${params.report.id}__${item.studentId}`,
      sessionReportId: params.report.id,
      studentId: item.studentId,
      studentName: item.studentName,
      classId: params.report.classId,
      className: params.report.className,
      teacherId: params.report.teacherId,
      teacherName: params.report.teacherName,
      date: params.report.scheduledDate,
      surah: item.tahfizh?.surah || "",
      ayahFrom: item.tahfizh?.ayahFrom || "",
      ayahTo: item.tahfizh?.ayahTo || "",
      quality: item.tahfizh?.quality || "",
      note: item.tahfizh?.note || "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
}

export function buildMurajaahLogsFromSession(params: {
  report: SessionReportRecord;
  students: SessionStudentReportRecord[];
}) {
  return params.students.flatMap((item) => {
    if (!item.murajaahFilled || !item.murajaahEntries?.length) {
      return [];
    }

    return item.murajaahEntries
      .filter((entry) => Number(entry.page) > 0 && Number(entry.durationMinutes) > 0)
      .map((entry) => ({
        id: `${params.report.id}__${item.studentId}__P${entry.page}`,
        sessionReportId: params.report.id,
        studentId: item.studentId,
        studentName: item.studentName,
        sourceType: "teacher" as const,
        sourceContext: "session_report" as const,
        classId: params.report.classId,
        className: params.report.className,
        teacherId: params.report.teacherId,
        teacherName: params.report.teacherName,
        date: params.report.scheduledDate,
        page: Number(entry.page),
        durationMinutes: Number(entry.durationMinutes || 0),
        quality: entry.quality || "",
        note: entry.note || "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
  });
}