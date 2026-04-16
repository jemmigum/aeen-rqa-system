import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  BatchStudentLearningSnapshotMap,
  StudentLearningSnapshot,
} from "@/types/guru-learning-snapshot";
import {
  buildSnapshotFromHistory,
  createEmptySnapshot,
} from "@/lib/modules/guru/guru-learning-snapshot-helpers";
import { getLatestStudentLearningHistory } from "@/lib/modules/guru/guru-student-history-repository";

function nowIso() {
  return new Date().toISOString();
}

function isTimestampLike(value: unknown): value is { toDate: () => Date } {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate?: unknown }).toDate === "function"
  );
}

function toIsoString(value: unknown, fallback = "") {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (isTimestampLike(value)) {
    return value.toDate().toISOString();
  }

  return fallback;
}

function normalizeSnapshot(
  id: string,
  raw: Partial<StudentLearningSnapshot>,
): StudentLearningSnapshot {
  return {
    id,
    studentId: raw.studentId || id,
    studentName: raw.studentName || "",

    lastSessionDate: toIsoString(raw.lastSessionDate, ""),
    lastScheduledDay: raw.lastScheduledDay || "",
    lastScheduledTime: raw.lastScheduledTime || "",

    lastTeacherId: raw.lastTeacherId || "",
    lastTeacherName: raw.lastTeacherName || "",

    lastClassId: raw.lastClassId || "",
    lastClassName: raw.lastClassName || "",

    lastProgram: raw.lastProgram || "",

    lastTahfizhSurah: raw.lastTahfizhSurah || "",
    lastTahfizhAyahFrom: raw.lastTahfizhAyahFrom || "",
    lastTahfizhAyahTo: raw.lastTahfizhAyahTo || "",
    lastTahfizhQuality: raw.lastTahfizhQuality || "unknown",
    lastTahfizhNote: raw.lastTahfizhNote || "",

    lastMurajaahSummary: raw.lastMurajaahSummary || "",
    lastMurajaahTotalMinutes: Number(raw.lastMurajaahTotalMinutes || 0),
    lastMurajaahPages: Array.isArray(raw.lastMurajaahPages)
      ? raw.lastMurajaahPages.map((item) => Number(item || 0)).filter(Boolean)
      : [],

    lastAttendanceStatus: raw.lastAttendanceStatus || "",
    lastLearningStatus: raw.lastLearningStatus || "",

    recommendedNextAction: raw.recommendedNextAction || "start_first_record",
    recommendedLabel: raw.recommendedLabel || "Belum ada histori belajar",
    recommendedAyahStart: raw.recommendedAyahStart || "",
    recommendedAyahEnd: raw.recommendedAyahEnd || "",

    daysSinceLastSession:
      typeof raw.daysSinceLastSession === "number" ||
      raw.daysSinceLastSession === null
        ? raw.daysSinceLastSession
        : null,

    snapshotSource: raw.snapshotSource || "bootstrap",
    snapshotUpdatedAt: toIsoString(raw.snapshotUpdatedAt, nowIso()),
    createdAt: toIsoString(raw.createdAt, nowIso()),
  };
}

function snapshotCollection(tenantId = DEFAULT_TENANT_ID) {
  return getServerCollectionRef("studentLearningSnapshots", tenantId);
}

function snapshotDoc(studentId: string, tenantId = DEFAULT_TENANT_ID) {
  return getServerDocRef("studentLearningSnapshots", studentId, tenantId);
}

export async function getStudentLearningSnapshot(
  studentId: string,
  params?: {
    tenantId?: string;
    studentName?: string;
    fallbackToHistory?: boolean;
  },
): Promise<StudentLearningSnapshot | null> {
  const tenantId = params?.tenantId || DEFAULT_TENANT_ID;

  if (!studentId) return null;

  if (!isAdminConfigured()) {
    return createEmptySnapshot({
      studentId,
      studentName: params?.studentName,
    });
  }

  const ref = snapshotDoc(studentId, tenantId);
  if (ref) {
    const snapshot = await ref.get();
    if (snapshot.exists) {
      return normalizeSnapshot(
        snapshot.id,
        snapshot.data() as Partial<StudentLearningSnapshot>,
      );
    }
  }

  if (!params?.fallbackToHistory) {
    return createEmptySnapshot({
      studentId,
      studentName: params?.studentName,
    });
  }

  const latestHistory = await getLatestStudentLearningHistory(studentId, tenantId);
  const built = buildSnapshotFromHistory(latestHistory);

  if (!built) {
    return createEmptySnapshot({
      studentId,
      studentName: params?.studentName,
    });
  }

  if (params?.studentName && !built.studentName) {
    built.studentName = params.studentName;
  }

  await upsertStudentLearningSnapshot(built, tenantId);
  return built;
}

export async function getStudentLearningSnapshotsByIds(
  students: Array<{ studentId: string; studentName?: string }>,
  tenantId = DEFAULT_TENANT_ID,
): Promise<BatchStudentLearningSnapshotMap> {
  const map: BatchStudentLearningSnapshotMap = {};

  await Promise.all(
    students.map(async (student) => {
      map[student.studentId] = await getStudentLearningSnapshot(student.studentId, {
        tenantId,
        studentName: student.studentName,
        fallbackToHistory: true,
      });
    }),
  );

  return map;
}

export async function upsertStudentLearningSnapshot(
  payload: StudentLearningSnapshot,
  tenantId = DEFAULT_TENANT_ID,
): Promise<StudentLearningSnapshot> {
  if (!payload.studentId) {
    throw new Error("studentId wajib diisi.");
  }

  if (!isAdminConfigured()) {
    return payload;
  }

  const ref = snapshotDoc(payload.studentId, tenantId);
  if (!ref) {
    throw new Error("Document studentLearningSnapshots tidak tersedia.");
  }

  const next = {
    ...payload,
    id: payload.studentId,
    snapshotUpdatedAt: nowIso(),
    createdAt: payload.createdAt || nowIso(),
  };

  await ref.set(next, { merge: true });
  return normalizeSnapshot(payload.studentId, next);
}

export async function rebuildStudentLearningSnapshotFromHistory(
  studentId: string,
  params?: {
    tenantId?: string;
    studentName?: string;
  },
): Promise<StudentLearningSnapshot> {
  const tenantId = params?.tenantId || DEFAULT_TENANT_ID;

  const latestHistory = await getLatestStudentLearningHistory(studentId, tenantId);
  const built = buildSnapshotFromHistory(latestHistory);

  const snapshot =
    built ||
    createEmptySnapshot({
      studentId,
      studentName: params?.studentName,
    });

  if (params?.studentName && !snapshot.studentName) {
    snapshot.studentName = params.studentName;
  }

  return upsertStudentLearningSnapshot(snapshot, tenantId);
}