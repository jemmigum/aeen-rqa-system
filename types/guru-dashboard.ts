export type GuruKpiTone =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "primary";

export type GuruAttendanceStatus =
  | "hadir"
  | "terlambat"
  | "izin"
  | "no-show"
  | "digantikan";

export type GuruQuickSessionStatus = "draft" | "submitted";

export type GuruQuickSessionOption = {
  id: string;
  classId: string;
  className: string;
  programName: string;
  teacherName: string;
  scheduleLabel: string;
  startTime: string;
  endTime: string;
  studentCount: number;
  needsFollowUpCount: number;
  needsEvaluationCount: number;
};

export type GuruQuickSessionDraft = {
  sessionId: string;
  teacherAttendance: GuruAttendanceStatus;
  reportStatus: GuruQuickSessionStatus;
  evaluatedStudentCount: number;
  followUpStudentCount: number;
  note: string;
};

export type GuruKpiItem = {
  id: string;
  title: string;
  value: string;
  helper?: string;
  delta?: string;
  progress: number;
  tone?: GuruKpiTone;
  sparkline?: number[];
};

export type GuruOpsItem = {
  id: string;
  title: string;
  value: string;
  helper?: string;
  tone?: GuruKpiTone;
  sparkline?: number[];
};

export type GuruScheduleStatus =
  | "soon"
  | "ongoing"
  | "completed"
  | "rescheduled"
  | "need-report";

export type GuruScheduleItem = {
  id: string;
  className: string;
  programName: string;
  scheduleLabel: string;
  startTime: string;
  endTime: string;
  studentCount: number;
  roomLabel: string;
  status: GuruScheduleStatus;
  needsEvaluationCount: number;
  followUpCount: number;
};

export type GuruDashboardSummary = {
  teacherName: string;
  headline: string;
  quickSessionOptions: GuruQuickSessionOption[];
  personalKpis: GuruKpiItem[];
  opsKpis: GuruOpsItem[];
  todaySchedule: GuruScheduleItem[];
  upcomingSchedule: GuruScheduleItem[];
};