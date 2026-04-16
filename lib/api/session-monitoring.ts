import { fetchJson } from "@/lib/api/http";
import type {
  ReportingAlertItem,
  SessionMonitoringDashboardPayload,
  SessionMonitoringRow,
  SessionReportDetailPayload,
} from "@/types/session-monitoring";

export type SessionMonitoringDashboardApiPayload = {
  ok: true;
  source: string;
  data: SessionMonitoringDashboardPayload;
};

export type SessionReportsListApiPayload = {
  ok: true;
  source: string;
  total: number;
  items: SessionMonitoringRow[];
};

export type SessionReportDetailApiPayload = {
  ok: true;
  source: string;
  data: SessionReportDetailPayload;
};

export type ReportingAlertsApiPayload = {
  ok: true;
  source: string;
  total: number;
  items: ReportingAlertItem[];
};

export async function getAdminSessionMonitoringApi() {
  return fetchJson<SessionMonitoringDashboardApiPayload>(
    "/api/admin/session-monitoring"
  );
}

export async function getAdminSessionReportsApi() {
  return fetchJson<SessionReportsListApiPayload>("/api/admin/session-reports");
}

export async function getAdminSessionReportDetailApi(reportId: string) {
  return fetchJson<SessionReportDetailApiPayload>(
    `/api/admin/session-reports/${reportId}`
  );
}

export async function getAdminReportingAlertsApi() {
  return fetchJson<ReportingAlertsApiPayload>("/api/admin/reporting-alerts");
}