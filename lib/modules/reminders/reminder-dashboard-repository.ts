import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type { ReminderDashboardNotificationItem } from "@/types/reminder";

function normalizeNotification(
  item: Partial<ReminderDashboardNotificationItem> & { id: string }
): ReminderDashboardNotificationItem {
  return {
    id: item.id,
    title: item.title || "Notifikasi",
    message: item.message || "",
    reminderId: item.reminderId || "",
    invoiceId: item.invoiceId || "",
    studentId: item.studentId || "",
    classId: item.classId || "",
    targetType: item.targetType || "",
    targetId: item.targetId || "",
    isRead: Boolean(item.isRead),
    createdAt: item.createdAt || "",
    updatedAt: item.updatedAt || "",
  };
}

export async function listDashboardNotificationsByStudentId(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<ReminderDashboardNotificationItem[]> {
  if (!studentId) {
    return [];
  }

  if (!isAdminConfigured()) {
    return [];
  }

  const collectionRef = getServerCollectionRef("notifications", tenantId);
  if (!collectionRef) {
    return [];
  }

  try {
    const snapshot = await collectionRef
      .where("studentId", "==", studentId)
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    return snapshot.docs.map((doc) =>
      normalizeNotification(doc.data() as ReminderDashboardNotificationItem & { id: string })
    );
  } catch {
    const snapshot = await collectionRef.where("studentId", "==", studentId).limit(100).get();

    return snapshot.docs
      .map((doc) =>
        normalizeNotification(doc.data() as ReminderDashboardNotificationItem & { id: string })
      )
      .sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""), "id")
      );
  }
}