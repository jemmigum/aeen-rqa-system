import "server-only";
import { getServerCollectionRef } from "@/lib/firestore/server-collections";

export async function runReminderEngine() {
  const ref = getServerCollectionRef("reminder_queue");
  if (!ref) throw new Error("DB not ready");

  const snap = await ref.limit(50).get();

  let sent = 0;
  let failed = 0;

  for (const doc of snap.docs) {
    const item = doc.data();

    try {
      // simulate send WA / notif
      await doc.ref.update({
        status: "sent",
        sentAt: new Date().toISOString(),
      });

      sent++;
    } catch {
      await doc.ref.update({
        status: "failed",
        retryCount: (item.retryCount || 0) + 1,
      });

      failed++;
    }
  }

  return { sent, failed };
}