import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  MurajaahLogRecord,
  StudentMurajaahHeatmapBundle,
  SubmitStandaloneMurajaahPayload,
} from "@/types/murajaah-heatmap";
import { buildMurajaahHeatmapBundle } from "@/lib/modules/murajaah/murajaah-heatmap-helpers";

export async function listMurajaahLogsByStudent(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID,
): Promise<MurajaahLogRecord[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const ref = getServerCollectionRef("murajaahLogs", tenantId);
  if (!ref) return [];

  const snapshot = await ref.limit(10000).get();

  return snapshot.docs
    .map((doc) => doc.data() as MurajaahLogRecord)
    .filter(
      (item) =>
        !item?.id?.includes("_meta") &&
        !(item as { isMeta?: boolean }).isMeta &&
        item.studentId === studentId,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getMurajaahHeatmapByStudent(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID,
): Promise<StudentMurajaahHeatmapBundle> {
  const logs = await listMurajaahLogsByStudent(studentId, tenantId);

  return buildMurajaahHeatmapBundle({
    studentId,
    logs,
  }) as unknown as StudentMurajaahHeatmapBundle;
}

export async function submitStandaloneMurajaahLog(
  payload: SubmitStandaloneMurajaahPayload,
  tenantId = DEFAULT_TENANT_ID,
) {
  const now = new Date().toISOString();

  const records: MurajaahLogRecord[] = payload.entries
    .filter(
      (entry) => Number(entry.page) > 0 && Number(entry.durationMinutes) > 0,
    )
    .map((entry, index) => ({
      id: `SELF-${payload.studentId}-${(entry.date || now).slice(0, 10)}-P${entry.page}-${index + 1}`,
      studentId: payload.studentId,
      studentName: payload.studentName,
      sourceType: "student",
      sourceContext: "student_self_log",
      date: entry.date || now.slice(0, 10),
      page: Number(entry.page),
      durationMinutes: Number(entry.durationMinutes),
      quality: entry.quality || "",
      note: entry.note || "",
      createdAt: now,
      updatedAt: now,
    }));

  if (!isAdminConfigured()) {
    return {
      ok: true,
      mode: "mock" as const,
      items: records,
      heatmap: buildMurajaahHeatmapBundle({
        studentId: payload.studentId,
        logs: records,
      }) as unknown as StudentMurajaahHeatmapBundle,
    };
  }

  await Promise.all(
    records.map(async (record) => {
      const ref = getServerDocRef("murajaahLogs", record.id, tenantId);
      if (!ref) return;
      await ref.set(record, { merge: true });
    }),
  );

  const heatmap = await getMurajaahHeatmapByStudent(
    payload.studentId,
    tenantId,
  );

  await Promise.all(
    heatmap.cells.map(async (cell) => {
      const ref = getServerDocRef("murajaahHeatmap", cell.id, tenantId);
      if (!ref) return;
      await ref.set(cell, { merge: true });
    }),
  );

  return {
    ok: true,
    mode: "firestore" as const,
    items: records,
    heatmap,
  };
}