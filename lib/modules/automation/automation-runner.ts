import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerDocRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { getStudentsAtRiskDecision } from "@/lib/modules/decision/decision-repository";
import { getAdminReportingAlerts } from "@/lib/modules/session-reports/session-monitoring-repository";
import { listInvoices } from "@/lib/modules/invoices/invoice-repository";
import type {
  AutomationLogItem,
  AutomationQueueItem,
  AutomationRule,
} from "@/types/automation";
import {
  buildAutomationQueueId,
  dedupeAutomationQueue,
  sortAutomationLogs,
} from "@/lib/modules/automation/automation-helpers";
import {
  getAutomationQueueItemById,
  listAutomationRules,
  upsertAutomationQueueItems,
  writeAutomationLogs,
} from "@/lib/modules/automation/automation-repository";

function nowIso() {
  return new Date().toISOString();
}

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

function buildLogMessage(item: AutomationQueueItem, status: AutomationLogItem["status"]) {
  if (status === "success") {
    return `Automation ${item.ruleType} berhasil diproses untuk ${item.targetName}.`;
  }

  if (status === "failed") {
    return `Automation ${item.ruleType} gagal diproses untuk ${item.targetName}.`;
  }

  if (status === "cancelled") {
    return `Automation ${item.ruleType} dibatalkan untuk ${item.targetName}.`;
  }

  return `Automation ${item.ruleType} dilewati untuk ${item.targetName}.`;
}

async function writeAutomationNotification(
  tenantId: string,
  item: AutomationQueueItem
) {
  const ref = getServerDocRef("notifications", `automation-${item.id}`, tenantId);
  if (!ref) return;

  await ref.set(
    {
      id: `automation-${item.id}`,
      type: "automation",
      title: `Automation: ${item.targetName}`,
      message: buildLogMessage(item, "success"),
      targetType: item.targetType,
      targetId: item.targetId,
      automationQueueId: item.id,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      isRead: false,
      studentId:
        typeof item.payload["studentId"] === "string" ? item.payload["studentId"] : "",
      invoiceId: item.targetType === "invoice" ? item.targetId : "",
    },
    { merge: true }
  );
}

function createInvoiceAutomationQueueItems(
  rule: AutomationRule,
  invoices: Awaited<ReturnType<typeof listInvoices>>["items"]
): AutomationQueueItem[] {
  const now = nowIso();

  return invoices
    .filter((invoice) => Number(invoice.outstandingAmount || 0) > 0)
    .filter((invoice) => {
      const normalizedStatus = String(invoice.status || "").toLowerCase();
      return (
        normalizedStatus === "overdue" ||
        normalizedStatus === "partial" ||
        normalizedStatus === "partially_paid" ||
        normalizedStatus === "unpaid" ||
        normalizedStatus === "issued"
      );
    })
    .map((invoice) => {
      const normalizedStatus = String(invoice.status || "").toLowerCase();
      const isCritical =
        normalizedStatus === "overdue" ||
        Number(invoice.outstandingAmount || 0) >= 1000000;

      return {
        id: buildAutomationQueueId(rule.type, invoice.id),
        ruleId: rule.id,
        ruleType: rule.type,
        targetType: "invoice",
        targetId: invoice.id,
        targetName: invoice.invoiceNumber,
        payload: {
          studentId: invoice.studentId || "",
          studentName: invoice.studentName || "",
          status: String(invoice.status || ""),
          outstandingAmount: invoice.outstandingAmount,
          dueDate: invoice.dueDate || "",
        },
        priority: isCritical ? "critical" : rule.priority,
        status: "pending",
        createdAt: now,
        processedAt: "",
        errorMessage: "",
      };
    });
}

function createMissingReportAutomationQueueItems(
  rule: AutomationRule,
  alerts: Awaited<ReturnType<typeof getAdminReportingAlerts>>
): AutomationQueueItem[] {
  const now = nowIso();

  return alerts
    .filter((alert) => alert.type === "missing_report")
    .map((alert) => ({
      id: buildAutomationQueueId(rule.type, alert.id),
      ruleId: rule.id,
      ruleType: rule.type,
      targetType: "teacher",
      targetId: alert.teacherId || alert.id,
      targetName: alert.title,
      payload: {
        alertId: alert.id,
        classId: alert.classId || "",
        sessionReportId: alert.sessionReportId || "",
        description: alert.description,
        severity: alert.severity,
      },
      priority: "critical",
      status: "pending",
      createdAt: now,
      processedAt: "",
      errorMessage: "",
    }));
}

function createStudentRiskAutomationQueueItems(
  rule: AutomationRule,
  students: Awaited<ReturnType<typeof getStudentsAtRiskDecision>>
): AutomationQueueItem[] {
  const now = nowIso();

  return students
    .filter((student) => student.priority === "critical" || student.priority === "high")
    .map((student) => ({
      id: buildAutomationQueueId(rule.type, student.studentId),
      ruleId: rule.id,
      ruleType: rule.type,
      targetType: "student",
      targetId: student.studentId,
      targetName: student.studentName,
      payload: {
        studentId: student.studentId,
        classId: student.classId || "",
        className: student.className || "",
        riskLevel: student.riskLevel,
        overdueInvoiceCount: student.overdueInvoiceCount,
        outstandingAmount: student.outstandingAmount,
        criticalReminderCount: student.criticalReminderCount,
      },
      priority: student.priority,
      status: "pending",
      createdAt: now,
      processedAt: "",
      errorMessage: "",
    }));
}

async function processQueueItems(
  items: AutomationQueueItem[],
  tenantId: string,
  dryRun: boolean
) {
  const now = nowIso();

  const processedQueue: AutomationQueueItem[] = [];
  const logs: AutomationLogItem[] = [];

  for (const item of items) {
    if (item.status === "cancelled") {
      processedQueue.push(item);
      logs.push({
        id: `${item.id}-log-${randomId()}`,
        ruleId: item.ruleId,
        ruleType: item.ruleType,
        targetType: item.targetType,
        targetId: item.targetId,
        targetName: item.targetName,
        status: "cancelled",
        message: buildLogMessage(item, "cancelled"),
        createdAt: now,
      });
      continue;
    }

    const successItem: AutomationQueueItem = {
      ...item,
      status: dryRun ? "skipped" : "success",
      processedAt: now,
      errorMessage: "",
    };

    processedQueue.push(successItem);

    if (!dryRun && isAdminConfigured()) {
      await writeAutomationNotification(tenantId, successItem);
    }

    logs.push({
      id: `${item.id}-log-${randomId()}`,
      ruleId: item.ruleId,
      ruleType: item.ruleType,
      targetType: item.targetType,
      targetId: item.targetId,
      targetName: item.targetName,
      status: dryRun ? "skipped" : "success",
      message: dryRun
        ? `Dry run untuk ${item.ruleType} pada ${item.targetName}.`
        : buildLogMessage(item, "success"),
      createdAt: now,
    });
  }

  return {
    processedQueue,
    logs,
  };
}

export async function runAutomationEngine(params?: {
  tenantId?: string;
  dryRun?: boolean;
}): Promise<{
  queued: number;
  processed: number;
  success: number;
  failed: number;
  skipped: number;
  queue: AutomationQueueItem[];
  logs: AutomationLogItem[];
}> {
  const tenantId = params?.tenantId ?? DEFAULT_TENANT_ID;
  const dryRun = Boolean(params?.dryRun);

  const rules = await listAutomationRules(tenantId);
  const enabledRules = rules.filter((rule) => rule.isEnabled);

  const [invoiceResponse, reportingAlerts, studentsAtRisk] = await Promise.all([
    listInvoices(tenantId, { limit: 1000 }),
    getAdminReportingAlerts(),
    getStudentsAtRiskDecision(tenantId),
  ]);

  let queueItems: AutomationQueueItem[] = [];

  for (const rule of enabledRules) {
    if (rule.type === "invoice_unpaid_followup") {
      queueItems = queueItems.concat(
        createInvoiceAutomationQueueItems(rule, invoiceResponse.items)
      );
      continue;
    }

    if (rule.type === "missing_report_followup") {
      queueItems = queueItems.concat(
        createMissingReportAutomationQueueItems(rule, reportingAlerts)
      );
      continue;
    }

    if (rule.type === "student_risk_followup") {
      queueItems = queueItems.concat(
        createStudentRiskAutomationQueueItems(rule, studentsAtRisk)
      );
    }
  }

  queueItems = dedupeAutomationQueue(queueItems);

  const { processedQueue, logs } = await processQueueItems(queueItems, tenantId, dryRun);

  if (!dryRun) {
    await upsertAutomationQueueItems(processedQueue, tenantId);
    await writeAutomationLogs(logs, tenantId);
  }

  return {
    queued: queueItems.length,
    processed: processedQueue.length,
    success: processedQueue.filter((item) => item.status === "success").length,
    failed: processedQueue.filter((item) => item.status === "failed").length,
    skipped: processedQueue.filter((item) => item.status === "skipped").length,
    queue: processedQueue,
    logs: sortAutomationLogs(logs),
  };
}

export async function retryAutomationQueueItem(params: {
  id: string;
  tenantId?: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const item = await getAutomationQueueItemById(params.id, tenantId);

  if (!item) {
    throw new Error("Automation queue item tidak ditemukan.");
  }

  const retriedItem: AutomationQueueItem = {
    ...item,
    status: "pending",
    processedAt: "",
    errorMessage: "",
    createdAt: nowIso(),
  };

  await upsertAutomationQueueItems([retriedItem], tenantId);

  return retriedItem;
}