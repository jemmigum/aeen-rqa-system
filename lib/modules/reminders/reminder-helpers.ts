import type { ReminderQueueItem, ReminderPriority, ReminderReasonCode } from "@/types/reminder";
import type { StudentOperationalSnapshot } from "@/types/student";
import type { InvoiceListItem, InvoiceUrgency } from "@/types/invoice";
import type { ClassOperationalSnapshot } from "@/types/class";
import type { ReportingAlertItem } from "@/types/session-monitoring";

function buildId(prefix: string, seed: string) {
  return `${prefix}-${seed.replace(/\s+/g, "-").toLowerCase()}`;
}

function nowIso() {
  return new Date().toISOString();
}

export function priorityRank(value: ReminderPriority) {
  if (value === "critical") return 4;
  if (value === "high") return 3;
  if (value === "medium") return 2;
  return 1;
}

export function normalizeScheduledAt(value: string, fallback = nowIso()) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString();
}

function alertSeverityToPriority(
  severity: ReportingAlertItem["severity"]
): ReminderPriority {
  if (severity === "danger") return "critical";
  if (severity === "warning") return "high";
  return "medium";
}

function invoiceUrgencyToPriority(urgency: InvoiceUrgency): ReminderPriority {
  if (urgency === "critical") return "critical";
  if (urgency === "high") return "high";
  if (urgency === "medium") return "medium";
  return "low";
}

function getInvoiceUpcomingReasonLabel(daysUntilDue: number | null) {
  if (daysUntilDue === 7) return "Jatuh tempo H-7";
  if (daysUntilDue === 3) return "Jatuh tempo H-3";
  if (daysUntilDue === 1) return "Jatuh tempo H-1";
  if (daysUntilDue === 0) return "Jatuh tempo hari ini";
  return "Reminder invoice";
}

function getInvoiceOverdueReasonLabel(daysOverdue: number | null) {
  if (daysOverdue === 1) return "Overdue H+1";
  if (daysOverdue === 3) return "Overdue H+3";
  if (daysOverdue === 7) return "Overdue H+7";
  if (daysOverdue === 14) return "Overdue H+14";
  return "Invoice overdue";
}

function getInvoiceReasonCode(
  invoice: InvoiceListItem
): ReminderReasonCode | null {
  const due = invoice.operationalSnapshot.daysUntilDue;
  const overdue = invoice.operationalSnapshot.daysOverdue;

  if (invoice.status === "overdue") {
    if (overdue === 1) return "invoice_overdue_h_plus_1";
    if (overdue === 3) return "invoice_overdue_h_plus_3";
    if (overdue === 7) return "invoice_overdue_h_plus_7";
    if (overdue === 14) return "invoice_overdue_h_plus_14";
    return null;
  }

  if (due === 7) return "invoice_h_minus_7";
  if (due === 3) return "invoice_h_minus_3";
  if (due === 1) return "invoice_h_minus_1";
  if (due === 0) return "invoice_due_today";

  return null;
}

function shouldGenerateInvoiceReminder(item: InvoiceListItem) {
  if (item.outstandingAmount <= 0) return false;
  return getInvoiceReasonCode(item) !== null;
}

function getInvoiceReasonMessage(item: InvoiceListItem) {
  if (item.status === "overdue") {
    return `Tagihan ${item.invoiceNumber} overdue ${item.operationalSnapshot.daysOverdue ?? 0} hari dengan sisa tagihan Rp${Math.round(
      item.outstandingAmount
    ).toLocaleString("id-ID")}.`;
  }

  if (item.operationalSnapshot.daysUntilDue === 0) {
    return `Tagihan ${item.invoiceNumber} jatuh tempo hari ini dengan sisa tagihan Rp${Math.round(
      item.outstandingAmount
    ).toLocaleString("id-ID")}.`;
  }

  return `Tagihan ${item.invoiceNumber} akan jatuh tempo ${item.operationalSnapshot.daysUntilDue ?? "-"} hari lagi dengan sisa tagihan Rp${Math.round(
    item.outstandingAmount
  ).toLocaleString("id-ID")}.`;
}

function getInvoiceReminderType(item: InvoiceListItem) {
  if (item.status === "overdue") return "invoice_overdue";
  if (item.operationalSnapshot.daysUntilDue === 0) return "invoice_due_today";
  return "invoice_upcoming";
}

export function isReminderDueNow(item: ReminderQueueItem, now = new Date()) {
  const scheduled = new Date(item.scheduledAtSort || item.scheduledAt);
  if (Number.isNaN(scheduled.getTime())) return true;
  return scheduled.getTime() <= now.getTime();
}

export function isReminderOverdue(item: ReminderQueueItem) {
  return item.type === "invoice_overdue" || (item.daysOverdue ?? 0) > 0;
}

export function buildStudentReminderQueue(
  students: StudentOperationalSnapshot[]
): ReminderQueueItem[] {
  const now = nowIso();

  return students
    .filter((item) => item.riskLevel === "Tinggi" || item.riskLevel === "Kritis")
    .map((item) => ({
      id: buildId("student-risk", item.record.id),
      type: "student_risk_followup",
      targetType: "student",
      targetId: item.record.id,
      targetName: item.record.fullName,
      sourceType: "student_risk",
      sourceId: item.record.id,
      sourceLabel: item.record.fullName,
      channel: ["wa", "dashboard"],
      scheduledAt: normalizeScheduledAt(item.record.startDate, now),
      scheduledAtSort: normalizeScheduledAt(item.record.startDate, now),
      priority: item.riskLevel === "Kritis" ? "critical" : "high",
      title: `Follow-up siswa ${item.record.fullName}`,
      message: `${item.primaryReason}. Prioritas: ${item.actionPriority}.`,
      actionLabel: "Hubungi siswa/ortu",
      status: "queued",
      reasonCode: "student_risk",
      reasonLabel: "Risiko siswa tinggi",
      studentId: item.record.id,
      recipientName: item.record.fullName,
      isAutoGenerated: true,
      attemptCount: 0,
      deliveredChannels: [],
      lastDeliveryChannel: "",
      createdAt: now,
      updatedAt: now,
    }));
}

export function buildInvoiceReminderQueue(
  invoices: InvoiceListItem[]
): ReminderQueueItem[] {
  const now = nowIso();

  return invoices
    .filter(shouldGenerateInvoiceReminder)
    .map((item) => {
      const priority = invoiceUrgencyToPriority(item.operationalSnapshot.urgency);
      const reasonCode = getInvoiceReasonCode(item);
      const dueIso = normalizeScheduledAt(item.dueDate || now, now);
      const reasonLabel =
        item.status === "overdue"
          ? getInvoiceOverdueReasonLabel(item.operationalSnapshot.daysOverdue)
          : getInvoiceUpcomingReasonLabel(item.operationalSnapshot.daysUntilDue);

      return {
        id: buildId("invoice", `${item.id}-${reasonCode || "standard"}`),
        type: getInvoiceReminderType(item),
        targetType: "invoice",
        targetId: item.id,
        targetName: item.studentName || "Siswa",
        sourceType: "invoice",
        sourceId: item.id,
        sourceLabel: item.invoiceNumber,
        channel: ["wa", "dashboard", "email"],
        scheduledAt: dueIso,
        scheduledAtSort: dueIso,
        priority,
        title:
          item.status === "overdue"
            ? `Tagih invoice overdue ${item.invoiceNumber}`
            : `Reminder invoice ${item.invoiceNumber}`,
        message: `${item.studentName || "Siswa"} — ${getInvoiceReasonMessage(item)}`,
        actionLabel:
          item.status === "overdue"
            ? "Tagih sekarang"
            : item.operationalSnapshot.daysUntilDue === 0
            ? "Tindak lanjuti hari ini"
            : "Ingatkan pembayaran",
        status: "queued",
        reasonCode: reasonCode || "manual",
        reasonLabel,
        invoiceId: item.id,
        studentId: item.studentId || "",
        amountDue: item.totalAmount,
        amountPaid: item.paidAmount,
        outstandingAmount: item.outstandingAmount,
        dueDate: item.dueDate || "",
        daysUntilDue: item.operationalSnapshot.daysUntilDue,
        daysOverdue: item.operationalSnapshot.daysOverdue,
        recipientName: item.studentName || "Siswa",
        isAutoGenerated: true,
        runKey: `${item.id}:${reasonCode || "standard"}`,
        attemptCount: 0,
        deliveredChannels: [],
        lastDeliveryChannel: "",
        createdAt: now,
        updatedAt: now,
      };
    });
}

export function buildClassReminderQueue(
  classes: ClassOperationalSnapshot[]
): ReminderQueueItem[] {
  const now = nowIso();

  return classes
    .filter(
      (item) =>
        item.healthLevel === "Warning" || item.healthLevel === "Regroup"
    )
    .map((item) => ({
      id: buildId("class-health", item.record.id),
      type: "class_health_followup",
      targetType: "class",
      targetId: item.record.id,
      targetName: item.record.name,
      sourceType: "class_health",
      sourceId: item.record.id,
      sourceLabel: item.record.name,
      channel: ["dashboard"],
      scheduledAt: now,
      scheduledAtSort: now,
      priority: item.healthLevel === "Regroup" ? "critical" : "high",
      title: `Kesehatan kelas ${item.record.name}`,
      message: `${item.primaryReason}. Aksi: ${item.actionPriority}.`,
      actionLabel: "Evaluasi kelas",
      status: "queued",
      reasonCode: "class_health",
      reasonLabel: "Class health follow-up",
      classId: item.record.id,
      isAutoGenerated: true,
      attemptCount: 0,
      deliveredChannels: [],
      lastDeliveryChannel: "",
      createdAt: now,
      updatedAt: now,
    }));
}

export function buildSessionAlertReminderQueue(
  alerts: ReportingAlertItem[]
): ReminderQueueItem[] {
  const now = nowIso();

  return alerts.map((item) => {
    const type =
      item.type === "missing_report"
        ? "missing_report"
        : item.type === "late_report"
        ? "late_report"
        : item.type === "high_absent"
        ? "high_absent"
        : item.type === "high_no_setoran"
        ? "high_no_setoran"
        : "honor_pending";

    const reasonCode: ReminderReasonCode =
      item.type === "missing_report"
        ? "missing_report"
        : item.type === "late_report"
        ? "late_report"
        : item.type === "high_absent"
        ? "high_absent"
        : item.type === "high_no_setoran"
        ? "high_no_setoran"
        : "honor_pending";

    return {
      id: buildId("session-alert", item.id),
      type,
      targetType: item.sessionReportId ? "session_report" : "teacher",
      targetId: item.sessionReportId || item.teacherId || item.classId || item.id,
      targetName: item.title,
      sourceType: "session_monitoring",
      sourceId: item.id,
      sourceLabel: item.title,
      channel: ["dashboard"],
      scheduledAt: normalizeScheduledAt(item.createdAt, now),
      scheduledAtSort: normalizeScheduledAt(item.createdAt, now),
      priority: alertSeverityToPriority(item.severity),
      title: item.title,
      message: item.description,
      actionLabel: "Tindak lanjuti",
      status: "queued",
      reasonCode,
      reasonLabel: item.type,
      sessionReportId: item.sessionReportId || "",
      classId: item.classId || "",
      isAutoGenerated: true,
      attemptCount: 0,
      deliveredChannels: [],
      lastDeliveryChannel: "",
      createdAt: now,
      updatedAt: now,
    };
  });
}

export function dedupeReminderQueue(
  items: ReminderQueueItem[]
): ReminderQueueItem[] {
  const map = new Map<string, ReminderQueueItem>();

  for (const item of items) {
    const existing = map.get(item.id);

    if (!existing) {
      map.set(item.id, item);
      continue;
    }

    if (priorityRank(item.priority) > priorityRank(existing.priority)) {
      map.set(item.id, item);
      continue;
    }

    if (
      priorityRank(item.priority) === priorityRank(existing.priority) &&
      String(item.scheduledAtSort || item.scheduledAt) <
        String(existing.scheduledAtSort || existing.scheduledAt)
    ) {
      map.set(item.id, item);
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    const priorityDiff = priorityRank(b.priority) - priorityRank(a.priority);
    if (priorityDiff !== 0) return priorityDiff;

    return String(a.scheduledAtSort || a.scheduledAt).localeCompare(
      String(b.scheduledAtSort || b.scheduledAt),
      "id"
    );
  });
}

export function buildReminderSummary(items: ReminderQueueItem[]) {
  return {
    queued: items.filter((item) => item.status === "queued").length,
    processing: items.filter((item) => item.status === "processing").length,
    sent: items.filter((item) => item.status === "sent").length,
    failed: items.filter((item) => item.status === "failed").length,
    cancelled: items.filter((item) => item.status === "cancelled").length,
    critical: items.filter((item) => item.priority === "critical").length,
    high: items.filter((item) => item.priority === "high").length,
    medium: items.filter((item) => item.priority === "medium").length,
    low: items.filter((item) => item.priority === "low").length,
    dueNow: items.filter((item) => isReminderDueNow(item)).length,
    overdue: items.filter((item) => isReminderOverdue(item)).length,
    dashboardChannel: items.filter((item) => item.channel.includes("dashboard")).length,
    waChannel: items.filter((item) => item.channel.includes("wa")).length,
    emailChannel: items.filter((item) => item.channel.includes("email")).length,
  };
}

export function buildOperationalReminderQueue(params: {
  students: StudentOperationalSnapshot[];
  invoices: InvoiceListItem[];
  classes: ClassOperationalSnapshot[];
  alerts: ReportingAlertItem[];
}): ReminderQueueItem[] {
  return dedupeReminderQueue([
    ...buildStudentReminderQueue(params.students),
    ...buildInvoiceReminderQueue(params.invoices),
    ...buildClassReminderQueue(params.classes),
    ...buildSessionAlertReminderQueue(params.alerts),
  ]);
}