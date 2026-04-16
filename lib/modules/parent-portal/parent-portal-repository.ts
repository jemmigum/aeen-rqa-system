import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerCollectionRef, getServerDocRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  ParentPortalOverview,
  ParentPortalPaymentHistoryResponse,
  ParentPortalProgressResponse,
} from "@/types/parent-portal";
import {
  buildMurajaahSummary,
  buildTahfizhSummary,
  buildTilawahSummary,
  countOverdueInvoices,
  countUnreadNotifications,
  normalizeInvoiceItems,
  normalizeNotificationItems,
  normalizePaymentItems,
  normalizeReminderItems,
  sumOutstandingInvoices,
  sumPaidPayments,
} from "@/lib/modules/parent-portal/parent-portal-helpers";

type RawDoc = Record<string, unknown> & { id?: string };

async function listCollectionByStudentId(params: {
  collectionName:
    | "murajaahLogs"
    | "quranLogs"
    | "notifications"
    | "reminderQueue"
    | "invoices"
    | "payments";
  studentId: string;
  tenantId?: string;
  orderField?: string;
  limit?: number;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  if (!isAdminConfigured()) {
    return [] as RawDoc[];
  }

  const collectionRef = getServerCollectionRef(params.collectionName, tenantId);
  if (!collectionRef) {
    return [] as RawDoc[];
  }

  try {
    const snapshot = await collectionRef
      .where("studentId", "==", params.studentId)
      .orderBy(params.orderField || "createdAt", "desc")
      .limit(params.limit || 200)
      .get();

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as RawDoc),
    }));
  } catch {
    const snapshot = await collectionRef
      .where("studentId", "==", params.studentId)
      .limit(params.limit || 200)
      .get();

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as RawDoc),
    }));
  }
}

async function getStudentDoc(studentId: string, tenantId = DEFAULT_TENANT_ID) {
  if (!isAdminConfigured()) {
    return null;
  }

  const ref = getServerDocRef("students", studentId, tenantId);
  if (!ref) return null;

  const snapshot = await ref.get();
  if (!snapshot.exists) return null;

  return {
    id: snapshot.id,
    ...(snapshot.data() as RawDoc),
  };
}

function extractClassName(studentDoc: RawDoc | null) {
  if (!studentDoc) return "-";
  return String(
    studentDoc.className ||
      studentDoc.classLabel ||
      studentDoc.groupName ||
      "-"
  );
}

function extractStudentName(studentDoc: RawDoc | null) {
  if (!studentDoc) return "Siswa";
  return String(
    studentDoc.fullName ||
      studentDoc.name ||
      studentDoc.studentName ||
      "Siswa"
  );
}

function extractRiskLevel(studentDoc: RawDoc | null) {
  if (!studentDoc) return "-";
  return String(studentDoc.riskLevel || studentDoc.healthLevel || "-");
}

function splitQuranLogs(logs: RawDoc[]) {
  const tahfizhLogs = logs.filter((item) => {
    const type = String(item.type || item.logType || item.category || "").toLowerCase();
    return type.includes("tahfizh") || type.includes("setoran");
  });

  const tilawahLogs = logs.filter((item) => {
    const type = String(item.type || item.logType || item.category || "").toLowerCase();
    return type.includes("tilawah");
  });

  return {
    tahfizhLogs,
    tilawahLogs,
  };
}

export async function getParentPortalOverview(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<ParentPortalOverview> {
  const [studentDoc, murajaahLogs, quranLogs, notificationDocs, reminderDocs, invoiceDocs, paymentDocs] =
    await Promise.all([
      getStudentDoc(studentId, tenantId),
      listCollectionByStudentId({
        collectionName: "murajaahLogs",
        studentId,
        tenantId,
        orderField: "createdAt",
        limit: 300,
      }),
      listCollectionByStudentId({
        collectionName: "quranLogs",
        studentId,
        tenantId,
        orderField: "createdAt",
        limit: 300,
      }),
      listCollectionByStudentId({
        collectionName: "notifications",
        studentId,
        tenantId,
        orderField: "createdAt",
        limit: 100,
      }),
      listCollectionByStudentId({
        collectionName: "reminderQueue",
        studentId,
        tenantId,
        orderField: "scheduledAtSort",
        limit: 100,
      }),
      listCollectionByStudentId({
        collectionName: "invoices",
        studentId,
        tenantId,
        orderField: "dueDate",
        limit: 100,
      }),
      listCollectionByStudentId({
        collectionName: "payments",
        studentId,
        tenantId,
        orderField: "createdAt",
        limit: 100,
      }),
    ]);

  const { tahfizhLogs, tilawahLogs } = splitQuranLogs(quranLogs);
  const notifications = normalizeNotificationItems(notificationDocs);
  const reminders = normalizeReminderItems(reminderDocs);
  const invoices = normalizeInvoiceItems(invoiceDocs);
  const payments = normalizePaymentItems(paymentDocs);

  return {
    studentId,
    studentName: extractStudentName(studentDoc),
    className: extractClassName(studentDoc),
    riskLevel: extractRiskLevel(studentDoc),
    activeReminderCount: reminders.filter(
      (item) => item.status === "queued" || item.status === "sent"
    ).length,
    unreadNotificationCount: countUnreadNotifications(notifications),
    overdueInvoiceCount: countOverdueInvoices(invoices),
    totalOutstandingAmount: sumOutstandingInvoices(invoices),
    murajaah: buildMurajaahSummary(murajaahLogs),
    tahfizh: buildTahfizhSummary(tahfizhLogs),
    tilawah: buildTilawahSummary(tilawahLogs),
    reminders: reminders.slice(0, 10),
    notifications: notifications.slice(0, 10),
    invoices: invoices.slice(0, 10),
    payments: payments.slice(0, 10),
  };
}

export async function getParentPortalProgress(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<ParentPortalProgressResponse> {
  const overview = await getParentPortalOverview(studentId, tenantId);

  return {
    ok: true,
    studentId: overview.studentId,
    studentName: overview.studentName,
    murajaah: overview.murajaah,
    tahfizh: overview.tahfizh,
    tilawah: overview.tilawah,
  };
}

export async function getParentPortalPaymentHistory(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<ParentPortalPaymentHistoryResponse> {
  const overview = await getParentPortalOverview(studentId, tenantId);

  return {
    ok: true,
    studentId: overview.studentId,
    studentName: overview.studentName,
    invoices: overview.invoices,
    payments: overview.payments,
    summary: {
      overdueInvoiceCount: overview.overdueInvoiceCount,
      totalOutstandingAmount: overview.totalOutstandingAmount,
      totalPaidAmount: sumPaidPayments(overview.payments),
    },
  };
}