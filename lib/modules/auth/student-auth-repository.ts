import "server-only";

import crypto from "node:crypto";
import { getAdminDb } from "@/lib/firebase/admin";
import type {
  StudentAuthProfile,
  StudentLoginPayload,
  StudentLoginResult,
  StudentSessionLookupResult,
  StudentSessionRecord,
} from "@/types/student-auth";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";
export const STUDENT_SESSION_COOKIE = "aeen_siswa_session";
export const STUDENT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

type StudentBillingShape = {
  currentStatus?: string;
  nextDueDate?: string;
};

type StudentDocShape = {
  id?: string;
  studentId?: string;
  legacyId?: string;
  fullName?: string;
  name?: string;
  phone?: string;
  email?: string;
  className?: string;
  program?: string;
  memberStatus?: string;
  accessTier?: string;
  initialPaymentStatus?: string;
  billing?: StudentBillingShape;
};

function studentsCollectionPath() {
  return `tenants/${TENANT_ID}/students`;
}

function studentSessionsCollectionPath() {
  return `tenants/${TENANT_ID}/studentSessions`;
}

function requireAdminDb() {
  const db = getAdminDb();

  if (!db) {
    throw new Error(
      "Firebase Admin belum siap. Pastikan serviceAccount.json dan konfigurasi Firebase Admin sudah benar.",
    );
  }

  return db;
}

function normalizeStudentId(value: string) {
  return value.trim().toUpperCase();
}

function normalizePhone(value: string) {
  return (value || "").replace(/\D/g, "");
}

function takeLastSixDigits(value: string) {
  const digits = normalizePhone(value);
  if (digits.length < 6) return "";
  return digits.slice(-6);
}

function buildProfile(
  studentId: string,
  raw: StudentDocShape,
): StudentAuthProfile {
  return {
    studentId,
    fullName: raw.fullName || raw.name || studentId,
    phone: raw.phone || "",
    email: raw.email || "",
    className: raw.className || "",
    program: raw.program || "-",
    memberStatus: raw.memberStatus || raw.initialPaymentStatus || "-",
    billingStatus: raw.billing?.currentStatus || "-",
    accessTier: raw.accessTier || "-",
  };
}

async function findStudentByStudentId(studentId: string) {
  const db = requireAdminDb();
  const normalizedStudentId = normalizeStudentId(studentId);

  const directDoc = await db
    .doc(`${studentsCollectionPath()}/${normalizedStudentId}`)
    .get();

  if (directDoc.exists) {
    return {
      id: directDoc.id,
      data: directDoc.data() as StudentDocShape,
    };
  }

  const byIdField = await db
    .collection(studentsCollectionPath())
    .where("id", "==", normalizedStudentId)
    .limit(1)
    .get();

  if (!byIdField.empty) {
    const doc = byIdField.docs[0];
    return {
      id: doc.id,
      data: doc.data() as StudentDocShape,
    };
  }

  const byStudentIdField = await db
    .collection(studentsCollectionPath())
    .where("studentId", "==", normalizedStudentId)
    .limit(1)
    .get();

  if (!byStudentIdField.empty) {
    const doc = byStudentIdField.docs[0];
    return {
      id: doc.id,
      data: doc.data() as StudentDocShape,
    };
  }

  const byLegacyIdField = await db
    .collection(studentsCollectionPath())
    .where("legacyId", "==", normalizedStudentId)
    .limit(1)
    .get();

  if (!byLegacyIdField.empty) {
    const doc = byLegacyIdField.docs[0];
    return {
      id: doc.id,
      data: doc.data() as StudentDocShape,
    };
  }

  return null;
}

export async function verifyStudentLogin(
  payload: StudentLoginPayload,
): Promise<StudentLoginResult> {
  const username = normalizeStudentId(payload.username || "");
  const password = (payload.password || "").trim();

  if (!username) {
    return {
      ok: false,
      message: "Student ID wajib diisi.",
    };
  }

  if (!password) {
    return {
      ok: false,
      message: "Password wajib diisi.",
    };
  }

  const student = await findStudentByStudentId(username);

  if (!student) {
    return {
      ok: false,
      message: "Student ID tidak ditemukan.",
    };
  }

  const studentId = normalizeStudentId(
    student.data.id || student.data.studentId || student.id,
  );

  const profile = buildProfile(studentId, student.data);
  const defaultPassword = takeLastSixDigits(profile.phone);

  if (!defaultPassword) {
    return {
      ok: false,
      message:
        "Nomor HP siswa belum tersedia atau belum valid, jadi password awal belum bisa dibuat. Hubungi admin.",
    };
  }

  if (password !== defaultPassword) {
    return {
      ok: false,
      message: "Password salah.",
    };
  }

  return {
    ok: true,
    profile,
  };
}

export async function createStudentSession(profile: StudentAuthProfile) {
  const db = requireAdminDb();

  const sessionId = crypto.randomUUID();
  const sessionToken = crypto.randomBytes(24).toString("hex");

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + STUDENT_SESSION_MAX_AGE_SECONDS * 1000,
  );

  const session: StudentSessionRecord = {
    id: sessionId,
    token: sessionToken,
    tenantId: TENANT_ID,
    studentId: profile.studentId,
    fullName: profile.fullName,
    role: "student",
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };

  await db.doc(`${studentSessionsCollectionPath()}/${sessionId}`).set(session);

  return {
    session,
    cookieValue: `${sessionId}.${sessionToken}`,
  };
}

export async function getStudentSessionByCookie(
  cookieValue: string | undefined,
): Promise<StudentSessionLookupResult> {
  if (!cookieValue) {
    return {
      ok: false,
      message: "Session cookie tidak ditemukan.",
    };
  }

  const [sessionId, token] = cookieValue.split(".");

  if (!sessionId || !token) {
    return {
      ok: false,
      message: "Format session tidak valid.",
    };
  }

  const db = requireAdminDb();
  const sessionDoc = await db
    .doc(`${studentSessionsCollectionPath()}/${sessionId}`)
    .get();

  if (!sessionDoc.exists) {
    return {
      ok: false,
      message: "Session tidak ditemukan.",
    };
  }

  const session = sessionDoc.data() as StudentSessionRecord;

  if (session.token !== token) {
    return {
      ok: false,
      message: "Token session tidak cocok.",
    };
  }

  const expiresAt = new Date(session.expiresAt);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() < Date.now()) {
    await db.doc(`${studentSessionsCollectionPath()}/${sessionId}`).delete();

    return {
      ok: false,
      message: "Session sudah kadaluarsa.",
    };
  }

  const student = await findStudentByStudentId(session.studentId);

  if (!student) {
    return {
      ok: false,
      message: "Data siswa session tidak ditemukan.",
    };
  }

  return {
    ok: true,
    session,
    profile: buildProfile(session.studentId, student.data),
  };
}

export async function deleteStudentSessionByCookie(
  cookieValue: string | undefined,
) {
  if (!cookieValue) return;

  const [sessionId] = (cookieValue || "").split(".");
  if (!sessionId) return;

  const db = requireAdminDb();

  await db
    .doc(`${studentSessionsCollectionPath()}/${sessionId}`)
    .delete()
    .catch(() => {
      return;
    });
}