import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";

export async function listScheduleRules(tenantId = DEFAULT_TENANT_ID) {
  const ref = getServerCollectionRef("scheduleRules", tenantId);
  if (!ref) return [];

  const snap = await ref.get();
  return snap.docs.map((d) => d.data());
}

export async function upsertScheduleRule(
  data: any,
  tenantId = DEFAULT_TENANT_ID
) {
  const ref = getServerCollectionRef("scheduleRules", tenantId);
  if (!ref) return;

  await ref.doc(data.id).set(data, { merge: true });
}