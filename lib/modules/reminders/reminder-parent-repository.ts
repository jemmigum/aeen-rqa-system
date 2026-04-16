import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import type {
  ReminderQueueItem,
  StudentReminderInboxInvoiceItem,
  StudentReminderInboxResponse,
} from "@/types/reminder";
import { listDashboardNotificationsByStudentId } from "@/lib/modules/reminders/reminder-dashboard-repository";
import { listReminders } from "@/lib/modules/reminders/reminder-repository";
import { listInvoices } from "@/lib/modules/invoices/invoice-repository";

function sortByDateDesc<T extends { createdAt?: string; scheduledAt?: string }>(items: T[]) {
  return [...items].sort((a, b) => {
    const left = String(b.createdAt || b.scheduledAt || "");
    const right = String(a.createdAt || a.scheduledAt || "");
    return left.localeCompare(right, "id");
  });
}

export async function getStudentReminderInbox(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentReminderInboxResponse> {
  if (!studentId) {
    return {
      ok: true,
      studentId,
      notifications: [],
      reminders: [],
      invoices: [],
      summary: {
        notificationCount: 0,
        activeReminderCount: 0,
        overdueInvoiceCount: 0,
        totalOutstandingAmount: 0,
      },
    };
  }

  const [notifications, reminders, invoiceResponse] = await Promise.all([
    listDashboardNotificationsByStudentId(studentId, tenantId),
    listReminders(tenantId),
    listInvoices(tenantId, { limit: 500 }),
  ]);

  const studentReminders: ReminderQueueItem[] = sortByDateDesc(
    reminders.filter(
      (item) =>
        item.studentId === studentId ||
        (item.targetType === "student" && item.targetId === studentId)
    )
  );

  const studentInvoices: StudentReminderInboxInvoiceItem[] = invoiceResponse.items
    .filter((item) => item.studentId === studentId)
    .map((item) => ({
      id: item.id,
      invoiceNumber: item.invoiceNumber,
      status: item.status,
      dueDate: item.dueDate || "",
      totalAmount: item.totalAmount,
      paidAmount: item.paidAmount,
      outstandingAmount: item.outstandingAmount,
      urgency: item.operationalSnapshot.urgency,
      xenditPaymentUrl: item.xenditInvoiceUrl || "",
    }))
    .sort((a, b) => String(b.dueDate || "").localeCompare(String(a.dueDate || ""), "id"));

  return {
    ok: true,
    studentId,
    notifications: sortByDateDesc(notifications),
    reminders: studentReminders,
    invoices: studentInvoices,
    summary: {
      notificationCount: notifications.length,
      activeReminderCount: studentReminders.filter(
        (item) => item.status === "queued" || item.status === "sent"
      ).length,
      overdueInvoiceCount: studentInvoices.filter((item) => item.status === "overdue").length,
      totalOutstandingAmount: studentInvoices.reduce(
        (total, item) => total + Number(item.outstandingAmount || 0),
        0
      ),
    },
  };
}