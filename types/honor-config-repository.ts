import "server-only";

import * as firebaseAdminModule from "@/lib/firebase/admin";
import type { HonorConfig, HonorPayoutRecord } from "@/types/honor-config";

type UnknownRecord = Record<string, unknown>;

type FirestoreLike = {
  collection: (path: string) => {
    doc: (id?: string) => {
      id: string;
      get: () => Promise<{
        exists: boolean;
        id: string;
        data: () => UnknownRecord;
      }>;
      set: (data: UnknownRecord, options?: { merge?: boolean }) => Promise<void>;
    };
    get: () => Promise<{
      docs: Array<{
        id: string;
        data: () => UnknownRecord;
      }>;
    }>;
  };
};

function getDb(): FirestoreLike {
  const maybeDb =
    (firebaseAdminModule as Record<string, unknown>).adminDb ??
    (firebaseAdminModule as Record<string, unknown>).db ??
    (firebaseAdminModule as Record<string, unknown>).firestore;

  if (
    !maybeDb ||
    typeof maybeDb !== "object" ||
    typeof (maybeDb as { collection?: unknown }).collection !== "function"
  ) {
    throw new Error('Firestore admin instance tidak ditemukan di "@/lib/firebase/admin".');
  }

  return maybeDb as FirestoreLike;
}

function honorConfigPath(tenantId: string) {
  return `tenants/${tenantId}/system`;
}

function honorPayoutsPath(tenantId: string) {
  return `tenants/${tenantId}/honorPayouts`;
}

function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toDateString(value: unknown): string | null {
  if (!value) return null;

  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { toDate?: () => Date }).toDate === "function"
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
  }

  return null;
}

export async function getHonorConfig(tenantId: string): Promise<HonorConfig> {
  const db = getDb();
  const ref = db.collection(honorConfigPath(tenantId)).doc("honorConfig");
  const snap = await ref.get();

  if (!snap.exists) {
    const fallback: HonorConfig = {
      id: "honorConfig",
      tenantId,
      unitRate: 35000,
      currency: "IDR",
      payoutNotes: null,
      createdAt: null,
      updatedAt: null,
    };

    await ref.set({
      ...fallback,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return fallback;
  }

  const raw = snap.data();

  return {
    id: "honorConfig",
    tenantId,
    unitRate: Math.max(0, toNumber(raw.unitRate, 35000)),
    currency: "IDR",
    payoutNotes: toStringOrNull(raw.payoutNotes),
    createdAt: toDateString(raw.createdAt),
    updatedAt: toDateString(raw.updatedAt),
  };
}

export async function upsertHonorConfig(params: {
  tenantId: string;
  unitRate: number;
  payoutNotes?: string | null;
}): Promise<HonorConfig> {
  const db = getDb();
  const ref = db.collection(honorConfigPath(params.tenantId)).doc("honorConfig");
  const now = new Date();

  await ref.set(
    {
      id: "honorConfig",
      tenantId: params.tenantId,
      unitRate: Math.max(0, params.unitRate),
      currency: "IDR",
      payoutNotes: params.payoutNotes ?? null,
      updatedAt: now,
      createdAt: now,
    },
    { merge: true },
  );

  return getHonorConfig(params.tenantId);
}

export async function createHonorPayoutRecord(
  tenantId: string,
  payload: Omit<HonorPayoutRecord, "id" | "tenantId" | "createdAt" | "updatedAt">,
): Promise<HonorPayoutRecord> {
  const db = getDb();
  const ref = db.collection(honorPayoutsPath(tenantId)).doc();
  const now = new Date();

  const doc: HonorPayoutRecord = {
    id: ref.id,
    tenantId,
    requestId: payload.requestId,
    teacherId: payload.teacherId,
    teacherName: payload.teacherName,
    totalUnits: payload.totalUnits,
    totalAmount: payload.totalAmount,
    currency: "IDR",
    paidAt: payload.paidAt,
    note: payload.note ?? null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  await ref.set({
    ...doc,
    createdAt: now,
    updatedAt: now,
    paidAt: payload.paidAt ? new Date(payload.paidAt) : now,
  });

  return doc;
}

export async function listHonorPayouts(
  tenantId: string,
): Promise<HonorPayoutRecord[]> {
  const db = getDb();
  const snapshot = await db.collection(honorPayoutsPath(tenantId)).get();

  return snapshot.docs
    .map((doc) => {
      const raw = doc.data();
      return {
        id: doc.id,
        tenantId,
        requestId: toStringOrNull(raw.requestId) ?? "",
        teacherId: toStringOrNull(raw.teacherId) ?? "",
        teacherName: toStringOrNull(raw.teacherName) ?? "Guru",
        totalUnits: Math.max(0, toNumber(raw.totalUnits, 0)),
        totalAmount: Math.max(0, toNumber(raw.totalAmount, 0)),
        currency: "IDR" as const,
        paidAt: toDateString(raw.paidAt),
        note: toStringOrNull(raw.note),
        createdAt: toDateString(raw.createdAt),
        updatedAt: toDateString(raw.updatedAt),
      };
    })
    .sort((a, b) =>
      String(b.paidAt || b.createdAt || "").localeCompare(
        String(a.paidAt || a.createdAt || ""),
        "id",
      ),
    );
}