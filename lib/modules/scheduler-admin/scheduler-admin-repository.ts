import "server-only";

import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";

const RULES = "scheduleRules";
const SESSIONS = "scheduledSessions";

export async function listScheduleRules(tenantId = DEFAULT_TENANT_ID) {
  const ref = getServerCollectionRef(RULES, tenantId);
  if (!ref) return [];

  const snap = await ref.get();
  return snap.docs.map((d) => d.data());
}

export async function saveGeneratedSessions(
  sessions: any[],
  tenantId = DEFAULT_TENANT_ID
) {
  const ref = getServerCollectionRef(SESSIONS, tenantId);
  if (!ref) return;

  const batch = ref.firestore.batch();

  sessions.forEach((s) => {
    const docRef = ref.doc(s.id);

    batch.set(docRef, {
      ...s,
      status: "scheduled",
      reminderStatus: "pending",
      createdAt: new Date().toISOString(),
    });
  });

  await batch.commit();
}