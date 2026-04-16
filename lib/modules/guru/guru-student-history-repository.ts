import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  StudentLearningHistoryItem,
  StudentLearningHistoryList,
} from "@/types/guru-learning-snapshot";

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

function normalizeHistoryItem(
  id: string,
  raw: Partial<StudentLearningHistoryItem>,
): StudentLearningHistoryItem {
  return {
    id,
    studentId: raw.studentId || "",
    studentName: raw.studentName || "",

    classId: raw.classId || "",
    className: raw.className || "",
    program: raw.program || "",

    teacherId: raw.teacherId || "",
    teacherName: raw.teacherName || "",

    sessionDate: toIsoString(raw.sessionDate, ""),
    scheduledDay: raw.scheduledDay || "",
    scheduledTime: raw.scheduledTime || "",

    attendanceStatus: raw.attendanceStatus || "",
    learningStatus: raw.learningStatus || "",

    tahfizh: raw.tahfizh
      ? {
          surah: raw.tahfizh.surah || "",
          ayahFrom: raw.tahfizh.ayahFrom || "",
          ayahTo: raw.tahfizh.ayahTo || "",
          quality: raw.tahfizh.quality || "",
          note: raw.tahfizh.note || "",
        }
      : undefined,

    murajaahEntries: Array.isArray(raw.murajaahEntries)
      ? raw.murajaahEntries.map((item) => ({
          page: Number(item.page || 0),
          durationMinutes: Number(item.durationMinutes || 0),
          quality: item.quality || "",
          note: item.note || "",
        }))
      : [],

    note: raw.note || "",
    reportId: raw.reportId || "",
    reportSubmittedAt: toIsoString(raw.reportSubmittedAt, ""),
    createdAt: toIsoString(raw.createdAt, nowIso()),
  };
}

function historyCollection(tenantId = DEFAULT_TENANT_ID) {
  return getServerCollectionRef("studentLearningHistory", tenantId);
}

function historyDoc(id: string, tenantId = DEFAULT_TENANT_ID) {
  return getServerDocRef("studentLearningHistory", id, tenantId);
}

export async function listStudentLearningHistory(
  studentId: string,
  params?: {
    tenantId?: string;
    limit?: number;
  },
): Promise<StudentLearningHistoryList> {
  const tenantId = params?.tenantId || DEFAULT_TENANT_ID;
  const limitCount = Math.max(1, Math.min(Number(params?.limit || 20), 100));

  if (!studentId) {
    return { items: [], total: 0 };
  }

  if (!isAdminConfigured()) {
    return { items: [], total: 0 };
  }

  const ref = historyCollection(tenantId);
  if (!ref) {
    return { items: [], total: 0 };
  }

  let docs:
    | FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[]
    | undefined;

  try {
    const snapshot = await ref
      .where("studentId", "==", studentId)
      .orderBy("sessionDate", "desc")
      .limit(limitCount)
      .get();

    docs = snapshot.docs;
  } catch {
    const snapshot = await ref.where("studentId", "==", studentId).get();
    docs = snapshot.docs
      .sort((a, b) => {
        const aDate = toIsoString(a.data().sessionDate, "");
        const bDate = toIsoString(b.data().sessionDate, "");
        return bDate.localeCompare(aDate, "id");
      })
      .slice(0, limitCount);
  }

  const items = docs
    .filter((doc) => doc.id !== "_bootstrap")
    .map((doc) =>
      normalizeHistoryItem(
        doc.id,
        doc.data() as Partial<StudentLearningHistoryItem>,
      ),
    );

  return {
    items,
    total: items.length,
  };
}

export async function getLatestStudentLearningHistory(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID,
): Promise<StudentLearningHistoryItem | null> {
  const result = await listStudentLearningHistory(studentId, {
    tenantId,
    limit: 1,
  });

  return result.items[0] ?? null;
}

export async function createStudentLearningHistoryItem(
  payload: Omit<StudentLearningHistoryItem, "id" | "createdAt">,
  tenantId = DEFAULT_TENANT_ID,
): Promise<StudentLearningHistoryItem> {
  if (!isAdminConfigured()) {
    throw new Error("Firebase Admin belum terkonfigurasi.");
  }

  const collection = historyCollection(tenantId);
  if (!collection) {
    throw new Error("Collection studentLearningHistory tidak tersedia.");
  }

  const ref = collection.doc();

  const data: StudentLearningHistoryItem = {
    id: ref.id,
    studentId: payload.studentId,
    studentName: payload.studentName || "",

    classId: payload.classId || "",
    className: payload.className || "",
    program: payload.program || "",

    teacherId: payload.teacherId || "",
    teacherName: payload.teacherName || "",

    sessionDate: payload.sessionDate || "",
    scheduledDay: payload.scheduledDay || "",
    scheduledTime: payload.scheduledTime || "",

    attendanceStatus: payload.attendanceStatus || "",
    learningStatus: payload.learningStatus || "",

    tahfizh: payload.tahfizh
      ? {
          surah: payload.tahfizh.surah || "",
          ayahFrom: payload.tahfizh.ayahFrom || "",
          ayahTo: payload.tahfizh.ayahTo || "",
          quality: payload.tahfizh.quality || "",
          note: payload.tahfizh.note || "",
        }
      : undefined,

    murajaahEntries: Array.isArray(payload.murajaahEntries)
      ? payload.murajaahEntries.map((item) => ({
          page: Number(item.page || 0),
          durationMinutes: Number(item.durationMinutes || 0),
          quality: item.quality || "",
          note: item.note || "",
        }))
      : [],

    note: payload.note || "",
    reportId: payload.reportId || "",
    reportSubmittedAt: payload.reportSubmittedAt || "",
    createdAt: nowIso(),
  };

  await ref.set(data);
  return data;
}

export async function upsertStudentLearningHistoryItem(
  id: string,
  payload: Partial<StudentLearningHistoryItem>,
  tenantId = DEFAULT_TENANT_ID,
): Promise<StudentLearningHistoryItem> {
  if (!id) {
    throw new Error("history id wajib diisi.");
  }

  if (!isAdminConfigured()) {
    throw new Error("Firebase Admin belum terkonfigurasi.");
  }

  const ref = historyDoc(id, tenantId);
  if (!ref) {
    throw new Error("Document studentLearningHistory tidak tersedia.");
  }

  const existing = await ref.get();
  const base = existing.exists
    ? normalizeHistoryItem(
        existing.id,
        existing.data() as Partial<StudentLearningHistoryItem>,
      )
    : normalizeHistoryItem(id, {});

  const next: StudentLearningHistoryItem = {
    ...base,
    ...payload,
    id,
    murajaahEntries: Array.isArray(payload.murajaahEntries)
      ? payload.murajaahEntries.map((item) => ({
          page: Number(item.page || 0),
          durationMinutes: Number(item.durationMinutes || 0),
          quality: item.quality || "",
          note: item.note || "",
        }))
      : base.murajaahEntries,
    tahfizh:
      payload.tahfizh !== undefined
        ? payload.tahfizh
          ? {
              surah: payload.tahfizh.surah || "",
              ayahFrom: payload.tahfizh.ayahFrom || "",
              ayahTo: payload.tahfizh.ayahTo || "",
              quality: payload.tahfizh.quality || "",
              note: payload.tahfizh.note || "",
            }
          : undefined
        : base.tahfizh,
  };

  await ref.set(next, { merge: true });
  return next;
}