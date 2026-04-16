import { classes, students } from "@/lib/mock/data";
import type { GuruDashboardSummary } from "@/types/guru-dashboard";
import {
  buildGuruDashboardSummary,
  buildPersonalKpis,
  buildQuickSessionOption,
  buildScheduleItem,
  calculateAttendanceRate,
  calculateAverageRating,
  calculateOnTimeReportRate,
  countFollowUpsFromQuickSessions,
  countPendingEvaluationsFromQuickSessions,
  countStudentsFromQuickSessions,
  buildOpsKpis,
} from "@/lib/modules/guru/guru-dashboard-helpers";

type GetGuruDashboardSummaryOptions = {
  teacherName?: string;
};

type MockClassLike = {
  id?: string;
  name?: string;
  teacher?: string;
  program?: string;
  day?: string;
  startTime?: string;
  endTime?: string;
  time?: string;
  roomLabel?: string;
  status?: string;
};

type MockStudentLike = {
  id?: string;
  className?: string;
  program?: string;
};

function filterTeacherClasses(teacherName: string): MockClassLike[] {
  const loweredTeacher = teacherName.toLowerCase();

  const matched = (classes as MockClassLike[]).filter((item) =>
    (item.teacher ?? "").toLowerCase().includes(loweredTeacher)
  );

  if (matched.length > 0) return matched;

  return (classes as MockClassLike[]).slice(0, 3);
}

function countStudentsByClassName(className: string): number {
  return (students as MockStudentLike[]).filter(
    (student) => (student.className ?? "").trim() === className.trim()
  ).length;
}

function inferProgramName(item: MockClassLike): string {
  return item.program || "RQA Aktif";
}

function inferScheduleLabel(item: MockClassLike, fallbackDay: string): string {
  const day = item.day || fallbackDay;
  const time =
    item.startTime || item.time
      ? `${item.startTime || item.time} WIB`
      : "Jadwal belum diatur";

  return `${day} • ${time}`;
}

function inferStartTime(item: MockClassLike, fallback: string): string {
  return item.startTime || item.time || fallback;
}

function inferEndTime(startTime: string): string {
  if (!startTime.includes(":")) return "60 menit";

  const [hourText, minuteText] = startTime.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return "60 menit";

  const totalMinutes = hour * 60 + minute + 60;
  const endHour = Math.floor(totalMinutes / 60)
    .toString()
    .padStart(2, "0");
  const endMinute = (totalMinutes % 60).toString().padStart(2, "0");

  return `${endHour}:${endMinute}`;
}

function buildMockQuickSessions(teacherName: string) {
  const teacherClasses = filterTeacherClasses(teacherName);

  return teacherClasses.slice(0, 3).map((item, index) => {
    const className = item.name || `Kelas ${index + 1}`;
    const startTime = inferStartTime(item, index === 0 ? "05:00" : index === 1 ? "07:00" : "20:00");
    const endTime = inferEndTime(startTime);
    const studentCount = countStudentsByClassName(className) || 7 + index * 2;
    const needsFollowUpCount = index === 0 ? 2 : index === 1 ? 1 : 3;
    const needsEvaluationCount = index === 0 ? 1 : index === 1 ? 3 : studentCount;

    return buildQuickSessionOption({
      id: item.id || `sess-${index + 1}`,
      classId: item.id || `cls-${index + 1}`,
      className,
      programName: inferProgramName(item),
      teacherName: item.teacher || teacherName,
      scheduleLabel: inferScheduleLabel(item, index === 0 ? "Senin" : index === 1 ? "Rabu" : "Jumat"),
      startTime,
      endTime,
      studentCount,
      needsFollowUpCount,
      needsEvaluationCount,
    });
  });
}

function buildMockTodaySchedule(teacherName: string) {
  const teacherClasses = filterTeacherClasses(teacherName);

  return teacherClasses.slice(0, 3).map((item, index) => {
    const className = item.name || `Kelas ${index + 1}`;
    const startTime = inferStartTime(item, index === 0 ? "05:00" : index === 1 ? "07:00" : "20:00");
    const endTime = inferEndTime(startTime);
    const studentCount = countStudentsByClassName(className) || 7 + index * 2;

    return buildScheduleItem({
      id: `today-${item.id || index + 1}`,
      className,
      programName: inferProgramName(item),
      scheduleLabel: "Hari ini",
      startTime,
      endTime,
      studentCount,
      roomLabel: `Zoom ${index + 1}`,
      status: index === 0 ? "completed" : index === 1 ? "need-report" : "soon",
      needsEvaluationCount: index === 0 ? 0 : index === 1 ? 3 : studentCount,
      followUpCount: index === 0 ? 2 : index === 1 ? 1 : 3,
    });
  });
}

function buildMockUpcomingSchedule(teacherName: string) {
  const teacherClasses = filterTeacherClasses(teacherName);

  return teacherClasses.slice(0, 3).map((item, index) => {
    const className = item.name || `Kelas ${index + 1}`;
    const startTime = inferStartTime(item, index === 0 ? "05:00" : index === 1 ? "07:00" : "20:00");
    const endTime = inferEndTime(startTime);
    const studentCount = countStudentsByClassName(className) || 7 + index * 2;

    return buildScheduleItem({
      id: `upcoming-${item.id || index + 1}`,
      className,
      programName: inferProgramName(item),
      scheduleLabel: index === 2 ? "Besok malam" : "Besok",
      startTime,
      endTime,
      studentCount,
      roomLabel: `Zoom ${index + 1}`,
      status: index === 1 ? "rescheduled" : "soon",
      needsEvaluationCount: studentCount,
      followUpCount: index === 0 ? 2 : index === 1 ? 1 : 3,
    });
  });
}

function buildMockPersonalKpis(teacherName: string) {
  const teacherClasses = filterTeacherClasses(teacherName);
  const scheduledSessions = Math.max(teacherClasses.length * 8, 1);
  const attendedSessions = Math.max(scheduledSessions - 1, 0);
  const totalReports = scheduledSessions;
  const onTimeReports = Math.max(totalReports - 2, 0);
  const totalRatingScore = 610;
  const totalRaters = 127;

  const attendanceRate = calculateAttendanceRate(scheduledSessions, attendedSessions);
  const onTimeReportRate = calculateOnTimeReportRate(totalReports, onTimeReports);
  const ratingAverage = calculateAverageRating(totalRatingScore, totalRaters);

  return buildPersonalKpis({
    attendanceRate,
    lateCount: 2,
    lateDelta: "-1 sesi",
    onTimeReportRate,
    ratingAverage,
    ratingCount: totalRaters,
  });
}

function buildMockOpsKpis(teacherName: string) {
  const quickSessions = buildMockQuickSessions(teacherName);

  return buildOpsKpis({
    activeSessions: quickSessions.length,
    studentsThisSession: countStudentsFromQuickSessions(quickSessions),
    pendingEvaluations: countPendingEvaluationsFromQuickSessions(quickSessions),
    needFollowUp: countFollowUpsFromQuickSessions(quickSessions),
  });
}

export async function getGuruDashboardSummary(
  options: GetGuruDashboardSummaryOptions = {}
): Promise<GuruDashboardSummary> {
  const teacherName = options.teacherName || "Ustadz Aji";

  const quickSessionOptions = buildMockQuickSessions(teacherName);
  const todaySchedule = buildMockTodaySchedule(teacherName);
  const upcomingSchedule = buildMockUpcomingSchedule(teacherName);
  const personalKpis = buildMockPersonalKpis(teacherName);
  const opsKpis = buildMockOpsKpis(teacherName);

  return buildGuruDashboardSummary({
    teacherName,
    quickSessionOptions,
    todaySchedule,
    upcomingSchedule,
    personalKpis,
    opsKpis,
  });
}