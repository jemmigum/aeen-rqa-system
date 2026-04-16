import "server-only";

import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { isAdminConfigured } from "@/lib/firebase/admin";

export type HonorConfig = {
  id: string;
  tenantId: string;
  unitRate: number;
  honorPerSession: number;
  honorPerStudentUnit: number;
  bonusPerPerfectAttendance: number;
  penaltyPerMissingReport: number;
  autoApproveEnabled: boolean;
  payoutCycle: "weekly" | "biweekly" | "monthly";
  payoutNotes: string;
  updatedAt: string;
};

export type HonorPayoutRecord = {
  id: string;
  tenantId: string;
  requestId?: string;
  teacherId: string;
  teacherName: string;
  amount: number;
  totalAmount?: number;
  currency?: string;
  paidAt?: string;
  status: "draft" | "requested" | "approved" | "paid" | "rejected";
  note: string | null;
  createdAt: string;
  updatedAt: string;
};

function nowIso() {
  return new Date().toISOString();
}

function defaultHonorConfig(tenantId: string): HonorConfig {
  return {
    id: "default",
    tenantId,
    unitRate: 50000,
    honorPerSession: 50000,
    honorPerStudentUnit: 0,
    bonusPerPerfectAttendance: 0,
    penaltyPerMissingReport: 0,
    autoApproveEnabled: false,
    payoutCycle: "monthly",
    payoutNotes: "",
    updatedAt: nowIso(),
  };
}

export async function getHonorConfig(
  tenantId = DEFAULT_TENANT_ID,
): Promise<HonorConfig> {
  const fallback = defaultHonorConfig(tenantId);

  if (!isAdminConfigured()) {
    return fallback;
  }

  const ref = getServerDocRef("honorConfigs", "default", tenantId);
  if (!ref) {
    return fallback;
  }

  const snap = await ref.get();
  if (!snap.exists) {
    await ref.set(fallback, { merge: true });
    return fallback;
  }

  const raw = (snap.data() || {}) as Partial<HonorConfig>;

  return {
    ...fallback,
    ...raw,
    id: "default",
    tenantId,
    unitRate: Number(raw.unitRate ?? raw.honorPerSession ?? fallback.unitRate),
    payoutNotes:
      typeof raw.payoutNotes === "string" ? raw.payoutNotes : fallback.payoutNotes,
    updatedAt:
      typeof raw.updatedAt === "string" && raw.updatedAt.trim()
        ? raw.updatedAt
        : fallback.updatedAt,
  };
}

export async function upsertHonorConfig(
  payload: Partial<HonorConfig>,
  tenantId = DEFAULT_TENANT_ID,
): Promise<HonorConfig> {
  const current = await getHonorConfig(tenantId);

  const next: HonorConfig = {
    ...current,
    ...payload,
    id: "default",
    tenantId,
    unitRate: Number(
      payload.unitRate ?? payload.honorPerSession ?? current.unitRate,
    ),
    payoutNotes:
      typeof payload.payoutNotes === "string"
        ? payload.payoutNotes
        : current.payoutNotes,
    updatedAt: nowIso(),
  };

  if (isAdminConfigured()) {
    const ref = getServerDocRef("honorConfigs", "default", tenantId);
    if (ref) {
      await ref.set(next, { merge: true });
    }
  }

  return next;
}

export async function listHonorPayouts(
  tenantId = DEFAULT_TENANT_ID,
): Promise<HonorPayoutRecord[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const collectionRef = getServerCollectionRef("honorPayouts", tenantId);
  if (!collectionRef) {
    return [];
  }

  try {
    const snapshot = await collectionRef
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    return snapshot.docs.map((doc) => {
      const raw = (doc.data() || {}) as Partial<HonorPayoutRecord>;

      return {
        id: doc.id,
        tenantId,
        requestId:
          typeof raw.requestId === "string" ? raw.requestId : undefined,
        teacherId: raw.teacherId || "",
        teacherName: raw.teacherName || "",
        amount: Number(raw.amount || raw.totalAmount || 0),
        totalAmount:
          typeof raw.totalAmount === "number"
            ? raw.totalAmount
            : Number(raw.amount || 0),
        currency:
          typeof raw.currency === "string" && raw.currency.trim()
            ? raw.currency
            : "IDR",
        paidAt: typeof raw.paidAt === "string" ? raw.paidAt : undefined,
        status: (raw.status || "draft") as HonorPayoutRecord["status"],
        note: typeof raw.note === "string" || raw.note === null ? raw.note : "",
        createdAt:
          typeof raw.createdAt === "string" && raw.createdAt.trim()
            ? raw.createdAt
            : nowIso(),
        updatedAt:
          typeof raw.updatedAt === "string" && raw.updatedAt.trim()
            ? raw.updatedAt
            : nowIso(),
      };
    });
  } catch {
    const snapshot = await collectionRef.limit(100).get();

    return snapshot.docs.map((doc) => {
      const raw = (doc.data() || {}) as Partial<HonorPayoutRecord>;

      return {
        id: doc.id,
        tenantId,
        requestId:
          typeof raw.requestId === "string" ? raw.requestId : undefined,
        teacherId: raw.teacherId || "",
        teacherName: raw.teacherName || "",
        amount: Number(raw.amount || raw.totalAmount || 0),
        totalAmount:
          typeof raw.totalAmount === "number"
            ? raw.totalAmount
            : Number(raw.amount || 0),
        currency:
          typeof raw.currency === "string" && raw.currency.trim()
            ? raw.currency
            : "IDR",
        paidAt: typeof raw.paidAt === "string" ? raw.paidAt : undefined,
        status: (raw.status || "draft") as HonorPayoutRecord["status"],
        note: typeof raw.note === "string" || raw.note === null ? raw.note : "",
        createdAt:
          typeof raw.createdAt === "string" && raw.createdAt.trim()
            ? raw.createdAt
            : nowIso(),
        updatedAt:
          typeof raw.updatedAt === "string" && raw.updatedAt.trim()
            ? raw.updatedAt
            : nowIso(),
      };
    });
  }
}

export async function createHonorPayoutRecord(
  payload: string | Record<string, unknown>,
  tenantId = DEFAULT_TENANT_ID,
): Promise<HonorPayoutRecord> {
  const normalized =
    typeof payload === "string"
      ? {
          teacherId: payload,
          teacherName: "",
          amount: 0,
          totalAmount: 0,
          currency: "IDR",
          paidAt: undefined,
          requestId: undefined,
          status: "draft" as const,
          note: "",
        }
      : {
          teacherId:
            typeof payload.teacherId === "string" ? payload.teacherId : "",
          teacherName:
            typeof payload.teacherName === "string" ? payload.teacherName : "",
          amount: Number(payload.amount ?? payload.totalAmount ?? 0),
          totalAmount: Number(payload.totalAmount ?? payload.amount ?? 0),
          currency:
            typeof payload.currency === "string" ? payload.currency : "IDR",
          paidAt:
            typeof payload.paidAt === "string" ? payload.paidAt : undefined,
          requestId:
            typeof payload.requestId === "string"
              ? payload.requestId
              : undefined,
          status:
            (typeof payload.status === "string"
              ? payload.status
              : "draft") as HonorPayoutRecord["status"],
          note:
            typeof payload.note === "string" || payload.note === null
              ? (payload.note as string | null)
              : "",
        };

  const data: HonorPayoutRecord = {
    id: `hp-${Date.now()}`,
    tenantId,
    requestId: normalized.requestId,
    teacherId: normalized.teacherId,
    teacherName: normalized.teacherName,
    amount: Number(normalized.amount || normalized.totalAmount || 0),
    totalAmount: Number(normalized.totalAmount || normalized.amount || 0),
    currency: normalized.currency || "IDR",
    paidAt: normalized.paidAt,
    status: normalized.status || "draft",
    note: normalized.note ?? "",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isAdminConfigured()) {
    const collectionRef = getServerCollectionRef("honorPayouts", tenantId);
    if (collectionRef) {
      const ref = collectionRef.doc();
      data.id = ref.id;
      await ref.set(data, { merge: true });
    }
  }

  return data;
}