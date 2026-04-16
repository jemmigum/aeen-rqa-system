import "server-only";

import crypto from "node:crypto";
import { getAdminDb } from "@/lib/firebase/admin";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

export const ADMIN_SESSION_COOKIE = "aeen_admin_session";

type AdminUserDoc = {
  id?: string;
  username?: string;
  password?: string;
  role?: string;
  fullName?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type AdminSessionDoc = {
  id: string;
  token: string;
  adminId: string;
  username: string;
  fullName: string;
  role: "admin";
  tenantId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminSessionProfile = {
  adminId: string;
  username: string;
  fullName: string;
  role: "admin";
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
  return `ASESSION-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildSessionToken() {
  return crypto.randomBytes(32).toString("hex");
}

function usersCollectionPath() {
  return `tenants/${TENANT_ID}/users`;
}

function sessionsCollectionPath() {
  return `tenants/${TENANT_ID}/adminSessions`;
}

function isAllowedAdminRole(role: unknown) {
  const value = String(role || "").trim().toLowerCase();
  return [
    "admin",
    "super_admin",
    "superadmin",
    "yayasan",
    "kepsek",
    "koordinator_tahfizh",
    "coordinator_tahfizh",
  ].includes(value);
}

export async function findAdminByUsername(username: string) {
  const db = requireAdminDb();
  const normalizedUsername = normalizeUsername(username);

  if (!normalizedUsername) {
    return null;
  }

  const byDocId = await db.doc(`${usersCollectionPath()}/${normalizedUsername}`).get();

  if (byDocId.exists) {
    const data = byDocId.data() as AdminUserDoc;
    if (isAllowedAdminRole(data.role)) {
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
  const data = doc.data() as AdminUserDoc;

  if (!isAllowedAdminRole(data.role)) {
    return null;
  }

  return {
    id: data.id || doc.id,
    data,
  };
}

export async function loginAdmin(params: {
  username: string;
  password: string;
}) {
  const admin = await findAdminByUsername(params.username);

  if (!admin) {
    return {
      ok: false as const,
      message: "Username admin tidak ditemukan.",
    };
  }

  const storedPassword = normalizePassword(admin.data.password || "");
  const inputPassword = normalizePassword(params.password);

  if (!storedPassword || storedPassword !== inputPassword) {
    return {
      ok: false as const,
      message: "Password admin salah.",
    };
  }

  if (admin.data.isActive === false) {
    return {
      ok: false as const,
      message: "Akun admin sedang nonaktif.",
    };
  }

  const db = requireAdminDb();
  const sessionId = buildSessionId();
  const sessionToken = buildSessionToken();
  const now = new Date().toISOString();

  const sessionDoc: AdminSessionDoc = {
    id: sessionId,
    token: sessionToken,
    adminId: admin.data.id || admin.id,
    username: normalizeUsername(admin.data.username || params.username),
    fullName: String(admin.data.fullName || admin.data.username || "Admin"),
    role: "admin",
    tenantId: TENANT_ID,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  await db.doc(`${sessionsCollectionPath()}/${sessionId}`).set(sessionDoc);

  return {
    ok: true as const,
    message: "Login admin berhasil.",
    cookieValue: `${sessionId}.${sessionToken}`,
    profile: {
      adminId: sessionDoc.adminId,
      username: sessionDoc.username,
      fullName: sessionDoc.fullName,
      role: "admin" as const,
    },
  };
}

export async function getAdminSessionByCookie(cookieValue?: string | null) {
  const raw = String(cookieValue || "").trim();

  if (!raw) {
    return {
      ok: false as const,
      message: "Session admin tidak ditemukan.",
    };
  }

  const [sessionId, token] = raw.split(".");

  if (!sessionId || !token) {
    return {
      ok: false as const,
      message: "Format session admin tidak valid.",
    };
  }

  const db = requireAdminDb();
  const snap = await db.doc(`${sessionsCollectionPath()}/${sessionId}`).get();

  if (!snap.exists) {
    return {
      ok: false as const,
      message: "Session admin tidak ditemukan di server.",
    };
  }

  const data = snap.data() as AdminSessionDoc;

  if (!data.isActive) {
    return {
      ok: false as const,
      message: "Session admin sudah nonaktif.",
    };
  }

  if (String(data.token || "") !== token) {
    return {
      ok: false as const,
      message: "Token session admin tidak cocok.",
    };
  }

  return {
    ok: true as const,
    profile: {
      adminId: data.adminId,
      username: data.username,
      fullName: data.fullName,
      role: "admin" as const,
    },
    sessionId,
  };
}

export async function logoutAdminByCookie(cookieValue?: string | null) {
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