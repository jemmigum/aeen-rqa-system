import "server-only";

import { getServerCollectionRef } from "@/lib/firestore/server-collections";

const COLLECTION = "reminderQueue";

export async function insertReminderQueue(items: any[], tenantId: string) {
  const ref = getServerCollectionRef(COLLECTION, tenantId);
  if (!ref) return;

  const batch = ref.firestore.batch();

  items.forEach((item) => {
    const docRef = ref.doc(item.id);

    batch.set(docRef, {
      ...item,
      status: "pending",
      retryCount: 0,
      createdAt: new Date().toISOString(),
    });
  });

  await batch.commit();
}

export async function getPendingReminders(tenantId: string) {
  const ref = getServerCollectionRef(COLLECTION, tenantId);
  if (!ref) return [];

  const snap = await ref.where("status", "==", "pending").limit(50).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}