import type {
  SessionReportBundle,
  SessionReportRecord,
  TeacherReportingStat,
} from "@/types/session-report";

export type SessionOperationalHealth =
  | "Sehat"
  | "Perlu Perhatian"
  | "Kritis";

export type SessionMonitoringSummary = {
  totalSessions: number;
  submittedSessions: number;
  onTimeSessions: number;
  lateSessions: number;
  missingSessions: number;
  honorEligibleSessions: number;
  honorPendingSessions: number;
  totalPresentStudents: number;
  totalAbsentStudents: number;
  totalPresentNoSetoran: number;
};

export type SessionMonitoringRow = {
  id: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  scheduledDate: string;
  scheduledDay: string;
  scheduledTime: string;
  reportStatus: string;
  reportDisciplineStatus: string;
  teacherTeachingStatus: string;
  totalStudentsPlanned: number;
  totalStudentsReported: number;
  totalStudentsPresent: number;
  totalStudentsAbsent: number;
  totalPresentNoSetoran: number;
  honorEligible: boolean;
  honorUnitCount: number;
  healthLevel: SessionOperationalHealth;
  primaryReason: string;
};

export type TeacherMonitoringRow = TeacherReportingStat & {
  healthLevel: SessionOperationalHealth;
  primaryReason: string;
};

export type ReportingAlertItem = {
  id: string;
  type:
    | "late_report"
    | "missing_report"
    | "high_absent"
    | "high_no_setoran"
    | "honor_pending";
  severity: "info" | "warning" | "danger";
  title: string;
  description: string;
  sessionReportId?: string;
  teacherId?: string;
  classId?: string;
  createdAt: string;
};

export type SessionMonitoringDashboardPayload = {
  summary: SessionMonitoringSummary;
  sessions: SessionMonitoringRow[];
  teachers: TeacherMonitoringRow[];
  alerts: ReportingAlertItem[];
};

export type SessionReportDetailPayload = {
  bundle: SessionReportBundle;
  derived: {
    absentRate: number;
    reportedRate: number;
    noSetoranRate: number;
    healthLevel: SessionOperationalHealth;
    primaryReason: string;
  };
};