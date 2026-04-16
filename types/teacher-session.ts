import type { SessionStudentReportRecord } from "@/types/session-report";
import type { ClassStatus } from "@/types/class";

export type TeacherClassRosterStudent = {
  id: string;
  fullName: string;
  program: string;
  classId: string;
  className: string;
  teacher: string;
  attendanceRiskNote?: string;
  billingStatus?: string;
  preferredDay?: string;
  preferredTime?: string;
};

export type TeacherClassSessionContext = {
  classId: string;
  className: string;
  program: string;
  teacherName: string;
  scheduledDay: string;
  scheduledTime: string;
  source: "firestore" | "mock";
  students: TeacherClassRosterStudent[];
};

export type TeacherClassListItem = {
  id: string;
  name: string;
  program: string;
  teacher: string;
  schedule: string;
  active: number;
  atRisk: number;
  unpaid: number;
  status: ClassStatus;
  source: "firestore" | "mock";
};

export type TeacherClassListResponse = {
  ok: true;
  source: "firestore" | "mock";
  items: TeacherClassListItem[];
};

export type TeacherClassSessionResponse = {
  ok: true;
  source: "firestore" | "mock";
  data: TeacherClassSessionContext;
};

export type TeacherSessionBuildDefaultsParams = {
  students: TeacherClassRosterStudent[];
};

export type TeacherSessionBuildDefaultsResult = SessionStudentReportRecord[];