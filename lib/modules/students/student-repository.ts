import "server-only";

import { students as mockStudents } from "@/lib/mock/data";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type { StudentRecord } from "@/types/student";
import type { StudentDetailBundle } from "@/types/student-history";
import {
  buildStudentOperationalSnapshots,
  toStudentOperationalSnapshot,
} from "@/lib/modules/students/student-helpers";
import { buildStudentHistorySummary } from "@/lib/modules/students/student-summary-helpers";

type UnknownRecord = Record<string, unknown>;

type FirestoreDocLike = {
  id: string;
  data: () => UnknownRecord;
};

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {};
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return fallback;
}

function isTruthyMetaFlag(value: unknown) {
  return value === true;
}

function normalizeStudentRecord(
  rawValue: unknown,
  docId?: string
): StudentRecord | null {
  const raw = asRecord(rawValue);

  const normalizedId = asString(raw.id) || asString(docId);
  if (!normalizedId || normalizedId === "_meta") {
    return null;
  }

  const isMeta = isTruthyMetaFlag(raw.isMeta);
  const isDeleted = isTruthyMetaFlag(raw.isDeleted);
  const status = asString(raw.status).toLowerCase();

  if (isMeta || isDeleted || status === "deleted") {
    return null;
  }

  return {
    ...(raw as StudentRecord),
    id: normalizedId,
    fullName:
      asString(raw.fullName) ||
      asString(raw.name) ||
      asString(raw.studentName) ||
      "Tanpa Nama",
  };
}

function sortStudentsByName(items: StudentRecord[]) {
  return [...items].sort((a, b) =>
    String(a.fullName || "").localeCompare(String(b.fullName || ""), "id", {
      sensitivity: "base",
    })
  );
}

async function listCollectionDocs(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<UnknownRecord[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const ref = getServerCollectionRef(collectionName, tenantId);
  if (!ref) return [];

  const snapshot = await ref.limit(5000).get();

  return snapshot.docs
    .map((doc: FirestoreDocLike): UnknownRecord => {
      const data = asRecord(doc.data());

      return {
        ...data,
        id: asString(data.id) || doc.id,
      };
    })
    .filter((item) => !isTruthyMetaFlag((item as UnknownRecord).isMeta));
}

export async function listStudents(
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentRecord[]> {
  if (!isAdminConfigured()) {
    return sortStudentsByName(mockStudents);
  }

  const collectionRef = getServerCollectionRef("students", tenantId);
  if (!collectionRef) {
    return [];
  }

  try {
    const snapshot = await collectionRef
      .orderBy("fullName", "asc")
      .limit(5000)
      .get();

    return snapshot.docs
      .map((doc: FirestoreDocLike) => normalizeStudentRecord(doc.data(), doc.id))
      .filter((item): item is StudentRecord => Boolean(item));
  } catch {
    const fallbackSnapshot = await collectionRef.limit(5000).get();

    const items = fallbackSnapshot.docs
      .map((doc: FirestoreDocLike) => normalizeStudentRecord(doc.data(), doc.id))
      .filter((item): item is StudentRecord => Boolean(item));

    return sortStudentsByName(items);
  }
}

export async function getStudentById(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentRecord | null> {
  if (!studentId) {
    return null;
  }

  if (!isAdminConfigured()) {
    return mockStudents.find((item) => String(item.id) === studentId) || null;
  }

  const ref = getServerDocRef("students", studentId, tenantId);
  if (ref) {
    const snapshot = await ref.get();
    if (snapshot.exists) {
      const normalized = normalizeStudentRecord(snapshot.data(), snapshot.id);
      if (normalized) {
        return normalized;
      }
    }
  }

  const collectionRef = getServerCollectionRef("students", tenantId);
  if (!collectionRef) {
    return null;
  }

  try {
    const queryRef = collectionRef as unknown as {
      where: (
        field: string,
        op: "==",
        value: unknown
      ) => {
        limit: (n: number) => {
          get: () => Promise<{ docs: FirestoreDocLike[] }>;
        };
      };
    };

    const querySnapshot = await queryRef.where("id", "==", studentId).limit(1).get();
    const firstDoc = querySnapshot.docs[0];

    if (!firstDoc) {
      return null;
    }

    return normalizeStudentRecord(firstDoc.data(), firstDoc.id);
  } catch {
    return null;
  }
}

export async function upsertStudent(
  student: StudentRecord,
  tenantId = DEFAULT_TENANT_ID
) {
  const normalizedId = asString(student?.id);

  const normalizedStudent: StudentRecord = {
    ...student,
    id: normalizedId,
    fullName:
      asString(student?.fullName) ||
      asString((student as unknown as UnknownRecord)?.name) ||
      "Tanpa Nama",
    updatedAt: new Date().toISOString(),
  };

  if (!isAdminConfigured()) {
    return {
      ok: true,
      mode: "mock" as const,
      student: normalizedStudent,
    };
  }

  if (!normalizedId) {
    return {
      ok: false,
      mode: "firestore" as const,
      student: normalizedStudent,
    };
  }

  const ref = getServerDocRef("students", normalizedId, tenantId);
  if (!ref) {
    return {
      ok: false,
      mode: "firestore" as const,
      student: normalizedStudent,
    };
  }

  await ref.set(normalizedStudent, { merge: true });

  return {
    ok: true,
    mode: "firestore" as const,
    student: normalizedStudent,
  };
}

export async function getStudentOperationalData(
  tenantId = DEFAULT_TENANT_ID
) {
  const [students, attendanceLogs, murajaahLogs, invoices, payments] =
    await Promise.all([
      listStudents(tenantId),
      listCollectionDocs("attendanceLogs", tenantId),
      listCollectionDocs("murajaahLogs", tenantId),
      listCollectionDocs("invoices", tenantId),
      listCollectionDocs("payments", tenantId),
    ]);

  return buildStudentOperationalSnapshots({
    students,
    attendanceLogs: attendanceLogs as unknown as {
      studentId: string;
      studentName?: string;
      sessionDate?: string;
      status?: string;
      learningStatus?: string;
    }[],
    murajaahLogs: murajaahLogs as unknown as {
      studentId: string;
      studentName?: string;
      date?: string;
      durationMinutes?: number;
      quality?: string;
      page?: number | string;
      pageFrom?: number | string;
      pageTo?: number | string;
    }[],
    invoices: invoices as unknown as {
      studentId?: string;
      studentName?: string;
      dueDate?: string;
      status?: string;
    }[],
    payments: payments as unknown as {
      studentId?: string;
      studentName?: string;
      paymentDate?: string;
    }[],
  });
}

export async function getStudentDetailBundle(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentDetailBundle | null> {
  const student = await getStudentById(studentId, tenantId);

  if (!student) {
    return null;
  }

  const [attendanceLogs, tahfizhLogs, murajaahLogs, invoices, payments] =
    await Promise.all([
      listCollectionDocs("attendanceLogs", tenantId),
      listCollectionDocs("tahfizhLogs", tenantId),
      listCollectionDocs("murajaahLogs", tenantId),
      listCollectionDocs("invoices", tenantId),
      listCollectionDocs("payments", tenantId),
    ]);

  const operational = toStudentOperationalSnapshot({
    student,
    attendanceLogs: attendanceLogs as unknown as {
      studentId: string;
      studentName?: string;
      sessionDate?: string;
      status?: string;
      learningStatus?: string;
    }[],
    murajaahLogs: murajaahLogs as unknown as {
      studentId: string;
      studentName?: string;
      date?: string;
      durationMinutes?: number;
      quality?: string;
      page?: number | string;
      pageFrom?: number | string;
      pageTo?: number | string;
    }[],
    invoices: invoices as unknown as {
      studentId?: string;
      studentName?: string;
      dueDate?: string;
      status?: string;
    }[],
    payments: payments as unknown as {
      studentId?: string;
      studentName?: string;
      paymentDate?: string;
    }[],
  });

  const summary = buildStudentHistorySummary({
    studentId: student.id,
    studentName: student.fullName,
    attendanceLogs: attendanceLogs as unknown as {
      studentId: string;
      studentName?: string;
      sessionDate?: string;
      status?: string;
      learningStatus?: string;
    }[],
    tahfizhLogs: tahfizhLogs as unknown as {
      studentId: string;
      studentName?: string;
      date?: string;
      surah?: string;
      ayahFrom?: number | string;
      ayahTo?: number | string;
      quality?: string;
    }[],
    murajaahLogs: murajaahLogs as unknown as {
      studentId: string;
      studentName?: string;
      date?: string;
      page?: number | string;
      pageFrom?: number | string;
      pageTo?: number | string;
      durationMinutes?: number;
      quality?: string;
    }[],
    invoices: invoices as unknown as {
      studentId?: string;
      studentName?: string;
      dueDate?: string;
      status?: string;
    }[],
    payments: payments as unknown as {
      studentId?: string;
      studentName?: string;
      paymentDate?: string;
    }[],
  });

  return {
    student,
    operational,
    summary,
  };
}