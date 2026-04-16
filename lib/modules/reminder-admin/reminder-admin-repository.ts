import "server-only";

import { getReminderSettings } from "@/lib/modules/admin-settings-cms/repository";

export type ReminderRule = {
  id: string;
  code:
    | "unpaid_invoice"
    | "missing_report"
    | "student_at_risk"
    | "admin_copy";
  label: string;
  enabled: boolean;
  hourOffset: number;
  retryLimit: number;
  adminCcEnabled: boolean;
  channel: ("dashboard" | "whatsapp" | "email")[];
  updatedAt: string;
};

function nowIso() {
  return new Date().toISOString();
}

export async function listReminderRules(
  _tenantId = "aeen-main"
): Promise<ReminderRule[]> {
  const settings = await getReminderSettings();
  const updatedAt = settings.updatedAt || nowIso();

  return [
    {
      id: "rule-unpaid-invoice",
      code: "unpaid_invoice",
      label: "Reminder tagihan belum dibayar",
      enabled: Boolean(settings.unpaidReminderEnabled),
      hourOffset: Number(settings.unpaidReminderHoursBefore || 24),
      retryLimit: Number(settings.retryLimit || 3),
      adminCcEnabled: Boolean(settings.adminCcEnabled),
      channel: ["dashboard", "whatsapp"],
      updatedAt,
    },
    {
      id: "rule-missing-report",
      code: "missing_report",
      label: "Reminder laporan sesi belum masuk",
      enabled: Boolean(settings.missingReportReminderEnabled),
      hourOffset: Number(settings.missingReportHoursAfter || 6),
      retryLimit: Number(settings.retryLimit || 3),
      adminCcEnabled: Boolean(settings.adminCcEnabled),
      channel: ["dashboard", "whatsapp"],
      updatedAt,
    },
    {
      id: "rule-student-risk",
      code: "student_at_risk",
      label: "Follow-up siswa berisiko",
      enabled: Boolean(settings.atRiskFollowupEnabled),
      hourOffset: 0,
      retryLimit: Number(settings.retryLimit || 3),
      adminCcEnabled: Boolean(settings.adminCcEnabled),
      channel: ["dashboard"],
      updatedAt,
    },
    {
      id: "rule-admin-copy",
      code: "admin_copy",
      label: "Kirim copy reminder ke admin",
      enabled: Boolean(settings.adminCcEnabled),
      hourOffset: 0,
      retryLimit: Number(settings.retryLimit || 3),
      adminCcEnabled: Boolean(settings.adminCcEnabled),
      channel: ["dashboard", "email"],
      updatedAt,
    },
  ];
}