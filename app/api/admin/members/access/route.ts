import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import {
  FieldValue,
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";
import { listMembers } from "@/lib/modules/members/member-repository";
import type {
  AccessTier,
  BillingPeriod,
  MemberListItem,
  MemberStatus,
  ProgramCode,
} from "@/types/member";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type ServiceAccountShape = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type AccessHealth = "healthy" | "needs_review" | "expired" | "candidate";

type MemberAccessItem = {
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  memberStatus: MemberStatus;
  accessTier: AccessTier;
  activeProgram: ProgramCode;
  billingPeriod: BillingPeriod;
  affiliateStatus: string;
  billingStatus: string;
  initialPaymentStatus: string;
  accessStartAt?: string | null;
  accessEndAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  accessHealth: AccessHealth;
  accessNotes: string[];
};

type AccessResponse = {
  ok: boolean;
  items: MemberAccessItem[];
  summary: {
    totalMembers: number;
    totalActive: number;
    totalInactive: number;
    totalCandidate: number;
    totalPaused: number;
    totalExpired: number;
    totalNeedsReview: number;
    byTier: {
      basic: number;
      candidate: number;
      active: number;
      premium: number;
      internal: number;
    };
  };
  message?: string;
};

type AccessPatchBody = {
  studentIds?: string[];
  updates?: {
    memberStatus?: MemberStatus;
    accessTier?: AccessTier;
    billingPeriod?: BillingPeriod;
    activeProgram?: ProgramCode;
    accessEndAt?: string | null;
  };
  actorName?: string;
};

let adminApp: App | null = null;
let adminDb: Firestore | null = null;

function nowIso() {
  return new Date().toISOString();
}

function clean(value?: string | null) {
  return (value || "").trim();
}

function lower(value?: string | null) {
  return clean(value).toLowerCase();
}

function getServiceAccountPath() {
  return process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";
}

function loadServiceAccount(): ServiceAccount {
  const filePath = path.resolve(process.cwd(), getServiceAccountPath());
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as ServiceAccountShape;

  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: parsed.private_key.replace(/\\n/g, "\n"),
  };
}

function getDb() {
  if (adminDb) return adminDb;

  if (!adminApp) {
    if (getApps().length > 0) {
      adminApp = getApps()[0] ?? null;
    }

    if (!adminApp) {
      adminApp = initializeApp({
        credential: cert(loadServiceAccount()),
      });
    }
  }

  adminDb = getFirestore(adminApp);
  return adminDb;
}

function memberAccessCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/memberAccess`);
}

function getAccessHealth(item: MemberListItem): AccessHealth {
  if (item.memberStatus === "active_candidate") return "candidate";

  if (item.accessEndAt) {
    const end = new Date(item.accessEndAt).getTime();
    if (!Number.isNaN(end) && end < Date.now()) {
      return "expired";
    }
  }

  const paidLike =
    ["done", "paid"].includes(lower(item.initialPaymentStatus)) ||
    ["paid", "active", "settled"].includes(lower(item.billingStatus));

  if (
    item.memberStatus === "active" &&
    (item.accessTier === "active" || item.accessTier === "premium") &&
    paidLike
  ) {
    return "healthy";
  }

  return "needs_review";
}

function getAccessNotes(item: MemberListItem): string[] {
  const notes: string[] = [];

  if (item.memberStatus === "active_candidate") {
    notes.push("Masih candidate, belum final active.");
  }

  if (item.memberStatus === "active" && item.accessTier === "basic") {
    notes.push("Status active tapi tier masih basic.");
  }

  if (
    item.memberStatus === "active" &&
    !["paid", "active", "settled"].includes(lower(item.billingStatus)) &&
    !["done", "paid"].includes(lower(item.initialPaymentStatus))
  ) {
    notes.push("Status active tetapi billing belum terlihat sehat.");
  }

  if (item.accessEndAt) {
    const end = new Date(item.accessEndAt).getTime();
    if (!Number.isNaN(end) && end < Date.now()) {
      notes.push("Akses sudah melewati access end date.");
    }
  }

  if (!notes.length) {
    notes.push("Akses terlihat rapi.");
  }

  return notes;
}

function toAccessItem(item: MemberListItem): MemberAccessItem {
  return {
    studentId: item.studentId,
    fullName: item.fullName,
    className: item.className || "",
    city: item.city || "",
    email: item.email || "",
    phone: item.phone || "",
    memberStatus: item.memberStatus,
    accessTier: item.accessTier,
    activeProgram: item.program,
    billingPeriod: item.billingPeriod,
    affiliateStatus: item.affiliateStatus,
    billingStatus: item.billingStatus || "",
    initialPaymentStatus: item.initialPaymentStatus || "",
    accessStartAt: item.accessStartAt ?? null,
    accessEndAt: item.accessEndAt ?? null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    accessHealth: getAccessHealth(item),
    accessNotes: getAccessNotes(item),
  };
}

function buildResponse(memberItems: MemberListItem[]): AccessResponse {
  const items = memberItems
    .map(toAccessItem)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"));

  return {
    ok: true,
    items,
    summary: {
      totalMembers: items.length,
      totalActive: items.filter((item) => item.memberStatus === "active").length,
      totalInactive: items.filter((item) => item.memberStatus === "inactive").length,
      totalCandidate: items.filter((item) => item.memberStatus === "active_candidate").length,
      totalPaused: items.filter((item) => item.memberStatus === "paused").length,
      totalExpired: items.filter((item) => item.accessHealth === "expired").length,
      totalNeedsReview: items.filter((item) => item.accessHealth === "needs_review").length,
      byTier: {
        basic: items.filter((item) => item.accessTier === "basic").length,
        candidate: items.filter((item) => item.accessTier === "candidate").length,
        active: items.filter((item) => item.accessTier === "active").length,
        premium: items.filter((item) => item.accessTier === "premium").length,
        internal: items.filter((item) => item.accessTier === "internal").length,
      },
    },
  };
}

function normalizeUpdates(
  raw: AccessPatchBody["updates"],
): AccessPatchBody["updates"] {
  if (!raw) return {};

  const normalized: AccessPatchBody["updates"] = {};

  if (typeof raw.memberStatus === "string") normalized.memberStatus = raw.memberStatus;
  if (typeof raw.accessTier === "string") normalized.accessTier = raw.accessTier;
  if (typeof raw.billingPeriod === "string") normalized.billingPeriod = raw.billingPeriod;
  if (typeof raw.activeProgram === "string") normalized.activeProgram = raw.activeProgram;
  if (typeof raw.accessEndAt === "string" || raw.accessEndAt === null) {
    normalized.accessEndAt = raw.accessEndAt;
  }

  return normalized;
}

export async function GET() {
  try {
    const result = await listMembers();
    return NextResponse.json(buildResponse(result.items));
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data member access.",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as AccessPatchBody;
    const studentIds = Array.isArray(body.studentIds)
      ? body.studentIds.filter(
          (id): id is string => typeof id === "string" && clean(id).length > 0,
        )
      : [];

    const updates = normalizeUpdates(body.updates);
    const actorName = clean(body.actorName) || "admin";

    if (!studentIds.length) {
      return NextResponse.json(
        { ok: false, message: "Pilih minimal 1 member." },
        { status: 400 },
      );
    }

    if (!updates || !Object.keys(updates).length) {
      return NextResponse.json(
        { ok: false, message: "Tidak ada perubahan access yang dikirim." },
        { status: 400 },
      );
    }

    const db = getDb();
    const batch = db.batch();

    for (const studentId of studentIds) {
      const ref = memberAccessCollection().doc(studentId);

      batch.set(
        ref,
        {
          studentId,
          ...updates,
          updatedAt: nowIso(),
          updatedBy: actorName,
          lastManualAccessUpdateAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }

    await batch.commit();

    const refreshed = await listMembers();
    const payload = buildResponse(refreshed.items);

    return NextResponse.json({
      ok: payload.ok,
      items: payload.items,
      summary: payload.summary,
      message: `${studentIds.length} member berhasil diupdate access-nya.`,
      updatedStudentIds: studentIds,
      updatedFields: Object.keys(updates),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal update member access.",
      },
      { status: 500 },
    );
  }
}