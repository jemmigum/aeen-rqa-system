import { fetchJson } from "@/lib/api/http";
import type { SessionReportBundle, TeacherReportingStat } from "@/types/session-report";

export type SessionReportsApiPayload = {
  ok: true;
  total: number;
  source: string;
  items: import("@/types/session-report").SessionReportRecord[];
};

export type SessionReportDetailApiPayload = {
  ok: true;
  source: string;
  data: SessionReportBundle;
};

export type SubmitSessionReportApiPayload = {
  ok: true;
  mode: "mock" | "firestore";
  data: SessionReportBundle;
};

export type TeacherReportingApiPayload = {
  ok: true;
  total: number;
  source: string;
  items: TeacherReportingStat[];
};

export async function getSessionReportsApi() {
  return fetchJson<SessionReportsApiPayload>("/api/session-reports");
}

export async function getSessionReportDetailApi(reportId: string) {
  return fetchJson<SessionReportDetailApiPayload>(`/api/session-reports/${reportId}`);
}

export async function submitSessionReportApi(payload: {
  report: Omit<
    import("@/types/session-report").SessionReportRecord,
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
  students: import("@/types/session-report").SessionStudentReportRecord[];
}) {
  return fetchJson<SubmitSessionReportApiPayload>("/api/session-reports/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getTeacherReportingApi() {
  return fetchJson<TeacherReportingApiPayload>("/api/teacher-reporting");
}