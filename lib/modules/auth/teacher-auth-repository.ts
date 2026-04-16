import "server-only";

import crypto from "node:crypto";
import { getAdminDb } from "@/lib/firebase/admin";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

export const TEACHER_SESSION_COOKIE = "aeen_teacher_session";

type TeacherUserDoc = {
  id?: string;
  username?: string;
  password?: string;
  role?: string;
  fullName?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type TeacherSessionDoc = {
  id: string;
  token: string;
  teacherId: string;
  username: string;
  fullName: string;
  role: "teacher";
  tenantId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TeacherSessionProfile = {
  teacherId: string;
  username: string;
  fullName: string;
  role: "teacher";
};

function requireAdminDb() {
  const db = getAdminDb();

  if (!db) {
    throw new Error(
      "Firebase Admin belum siap. Pastikan serviceAccount.json valid.",
    );
  }

  return db;
}

function normalizeUsername(value: string) {
  return String(value || "").trim().toLowerCase();
}

function normalizePassword(value: string) {
  return String(value || "").trim();
}

function buildSessionId() {
  return `GSESSION-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

function usersCollectionPath() {
  return `tenants/${TENANT_ID}/users`;
}

function sessionsCollectionPath() {
  return `tenants/${TENANT_ID}/teacherSessions`;
}

export async function findTeacherByUsername(username: string) {
  const db = requireAdminDb();
  const normalizedUsername = normalizeUsername(username);

  if (!normalizedUsername) {
    return null;
  }

  const byDocId = await db
    .doc(`${usersCollectionPath()}/${normalizedUsername}`)
    .get();

  if (byDocId.exists) {
    const data = byDocId.data() as TeacherUserDoc;
    if (String(data.role || "").toLowerCase() === "teacher") {
      return {
        id: data.id || byDocId.id,
        data,
      };
    }
  }

  const querySnap = await db
    .collection(usersCollectionPath())
    .where("username", "==", normalizedUsername)
    .limit(1)
    .get();

  if (querySnap.empty) {
    return null;
  }

  const doc = querySnap.docs[0];
  const data = doc.data() as TeacherUserDoc;

  if (String(data.role || "").toLowerCase() !== "teacher") {
    return null;
  }

  return {
    id: data.id || doc.id,
    data,
  };
}

export async function loginTeacher(params: {
  username: string;
  password: string;
}) {
  const teacher = await findTeacherByUsername(params.username);

  if (!teacher) {
    return {
      ok: false as const,
      message: "Username guru tidak ditemukan.",
    };
  }

  const storedPassword = normalizePassword(teacher.data.password || "");
  const inputPassword = normalizePassword(params.password);

  if (!storedPassword || storedPassword !== inputPassword) {
    return {
      ok: false as const,
      message: "Password guru salah.",
    };
  }

  if (teacher.data.isActive === false) {
    return {
      ok: false as const,
      message: "Akun guru sedang nonaktif.",
    };
  }

  const db = requireAdminDb();
  const sessionId = buildSessionId();
  const sessionToken = buildSessionToken();
  const now = new Date().toISOString();

  const sessionDoc: TeacherSessionDoc = {
    id: sessionId,
    token: sessionToken,
    teacherId: teacher.data.id || teacher.id,
    username: normalizeUsername(teacher.data.username || params.username),
    fullName: String(teacher.data.fullName || teacher.data.username || "Guru"),
    role: "teacher",
    tenantId: TENANT_ID,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.doc(`${sessionsCollectionPath()}/${sessionId}`).set(sessionDoc);

  return {
    ok: true as const,
    message: "Login guru berhasil.",
    cookieValue: `${sessionId}.${sessionToken}`,
    profile: {
      teacherId: sessionDoc.teacherId,
      username: sessionDoc.username,
      fullName: sessionDoc.fullName,
      role: "teacher" as const,
    },
  };
}

export async function getTeacherSessionByCookie(cookieValue?: string | null) {
  const raw = String(cookieValue || "").trim();

  if (!raw) {
    return {
      ok: false as const,
      message: "Session guru tidak ditemukan.",
    };
  }

  const [sessionId, token] = raw.split(".");

  if (!sessionId || !token) {
    return {
      ok: false as const,
      message: "Format session guru tidak valid.",
    };
  }

  const db = requireAdminDb();
  const snap = await db.doc(`${sessionsCollectionPath()}/${sessionId}`).get();

  if (!snap.exists) {
    return {
      ok: false as const,
      message: "Session guru tidak ditemukan di server.",
    };
  }

  const data = snap.data() as TeacherSessionDoc;

  if (!data.isActive) {
    return {
      ok: false as const,
      message: "Session guru sudah nonaktif.",
    };
  }

  if (String(data.token || "") !== token) {
    return {
      ok: false as const,
      message: "Token session guru tidak cocok.",
    };
  }

  return {
    ok: true as const,
    profile: {
      teacherId: data.teacherId,
      username: data.username,
      fullName: data.fullName,
      role: "teacher" as const,
    },
    sessionId,
  };
}

export async function logoutTeacherByCookie(cookieValue?: string | null) {
  const raw = String(cookieValue || "").trim();

  if (!raw) {
    return;
  }

  const [sessionId] = raw.split(".");

  if (!sessionId) {
    return;
  }

  const db = requireAdminDb();
  await db.doc(`${sessionsCollectionPath()}/${sessionId}`).delete().catch(() => {
    return;
  });
}