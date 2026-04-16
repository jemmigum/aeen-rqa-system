import "server-only";

import {
  getSessionReportBundle,
  listSessionReports,
  listTeacherReportingStats,
} from "@/lib/modules/session-reports/session-report-repository";
import {
  buildSessionDetailDerived,
  buildSessionMonitoringDashboard,
} from "@/lib/modules/session-reports/session-monitoring-helpers";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";

export async function getAdminSessionMonitoringDashboard(
  tenantId = DEFAULT_TENANT_ID
) {
  const [reports, teachers] = await Promise.all([
    listSessionReports(tenantId),
    listTeacherReportingStats(tenantId),
  ]);

  return buildSessionMonitoringDashboard({
    reports,
    teachers,
  });
}

export async function getAdminSessionReportsList(
  tenantId = DEFAULT_TENANT_ID
) {
  const reports = await listSessionReports(tenantId);
  const teachers = await listTeacherReportingStats(tenantId);

  return buildSessionMonitoringDashboard({
    reports,
    teachers,
  }).sessions;
}

export async function getAdminReportingAlerts(
  tenantId = DEFAULT_TENANT_ID
) {
  const reports = await listSessionReports(tenantId);
  const teachers = await listTeacherReportingStats(tenantId);

  return buildSessionMonitoringDashboard({
    reports,
    teachers,
  }).alerts;
}

export async function getAdminSessionReportDetail(
  reportId: string,
  tenantId = DEFAULT_TENANT_ID
) {
  const bundle = await getSessionReportBundle(reportId, tenantId);

  if (!bundle) {
    return null;
  }

  return {
    bundle,
    derived: buildSessionDetailDerived(bundle),
  };
}