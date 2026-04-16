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
import type { MemberListItem } from "@/types/member";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type ServiceAccountShape = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type EntitlementEditableField =
  | "ebookFree"
  | "ecourseAccess"
  | "hafalanHistoryAccess"
  | "heatmapAccess"
  | "affiliateAccess"
  | "webinarRecordingAccess";

type EntitlementFlags = Record<EntitlementEditableField, boolean>;

type EntitlementHealth =
  | "healthy"
  | "needs_upgrade"
  | "access_leak"
  | "review";

type EntitlementItem = {
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  memberStatus: string;
  accessTier: string;
  program: string;
  billingPeriod: string;
  billingStatus: string;
  initialPaymentStatus: string;
  affiliateStatus: string;
  entitlementHealth: EntitlementHealth;
  mismatchReasons: string[];
  ebookFree: boolean;
  ecourseAccess: boolean;
  hafalanHistoryAccess: boolean;
  heatmapAccess: boolean;
  affiliateAccess: boolean;
  webinarRecordingAccess: boolean;
  updatedAt?: string;
};

type EntitlementSummary = {
  totalMembers: number;
  totalHealthy: number;
  totalNeedsUpgrade: number;
  totalAccessLeak: number;
  totalReview: number;
  totalWithEbook: number;
  totalWithEcourse: number;
  totalWithHeatmap: number;
  totalWithAffiliate: number;
  totalWithWebinar: number;
};

type EntitlementResponse = {
  ok: boolean;
  items: EntitlementItem[];
  summary: EntitlementSummary;
  message?: string;
};

type EntitlementPatchBody = {
  studentIds?: string[];
  updates?: Partial<EntitlementFlags>;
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

function memberEntitlementsCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/memberEntitlements`);
}

function isPaidLike(item: MemberListItem) {
  const initialPayment = lower(item.initialPaymentStatus);
  const billingStatus = lower(item.billingStatus);

  return (
    initialPayment === "done" ||
    initialPayment === "paid" ||
    billingStatus === "paid" ||
    billingStatus === "active" ||
    billingStatus === "settled"
  );
}

function shouldHavePremiumLearning(item: MemberListItem) {
  return item.memberStatus === "active" && isPaidLike(item);
}

function shouldHaveHeatmap(item: MemberListItem) {
  return (
    item.memberStatus === "active" &&
    isPaidLike(item) &&
    (item.program === "RQA" || item.program === "OSHA")
  );
}

function shouldAlwaysHaveBasicRetention(item: MemberListItem) {
  return true;
}

function getMismatchReasons(item: MemberListItem): string[] {
  const reasons: string[] = [];
  const shouldHaveLearning = shouldHavePremiumLearning(item);
  const shouldHaveMap = shouldHaveHeatmap(item);

  if (shouldAlwaysHaveBasicRetention(item) && !item.ebookFree) {
    reasons.push("Member belum mendapat free ebook.");
  }

  if (shouldAlwaysHaveBasicRetention(item) && !item.affiliateAccess) {
    reasons.push("Akses affiliate belum aktif.");
  }

  if (shouldHaveLearning && !item.ecourseAccess) {
    reasons.push("Member aktif berbayar belum mendapat akses eCourse.");
  }

  if (shouldHaveLearning && !item.hafalanHistoryAccess) {
    reasons.push("Member aktif berbayar belum mendapat history hafalan.");
  }

  if (shouldHaveLearning && !item.webinarRecordingAccess) {
    reasons.push("Member aktif berbayar belum mendapat rekaman webinar.");
  }

  if (shouldHaveMap && !item.heatmapAccess) {
    reasons.push("Program premium aktif belum mendapat heatmap.");
  }

  if (
    item.memberStatus !== "active" &&
    (item.ecourseAccess ||
      item.hafalanHistoryAccess ||
      item.heatmapAccess ||
      item.webinarRecordingAccess)
  ) {
    reasons.push("Member nonaktif masih memiliki akses premium.");
  }

  if (
    !isPaidLike(item) &&
    (item.ecourseAccess || item.hafalanHistoryAccess || item.webinarRecordingAccess)
  ) {
    reasons.push("Akses pembelajaran premium aktif padahal billing belum sehat.");
  }

  return reasons;
}

function getEntitlementHealth(item: MemberListItem): EntitlementHealth {
  const mismatchReasons = getMismatchReasons(item);

  if (!mismatchReasons.length) {
    return "healthy";
  }

  const hasLeak = mismatchReasons.some(
    (reason) =>
      reason.includes("nonaktif masih memiliki akses premium") ||
      reason.includes("billing belum sehat"),
  );

  const hasUpgrade = mismatchReasons.some(
    (reason) =>
      reason.includes("belum mendapat") || reason.includes("belum aktif"),
  );

  if (hasLeak) return "access_leak";
  if (hasUpgrade) return "needs_upgrade";
  return "review";
}

function toEntitlementItem(item: MemberListItem): EntitlementItem {
  return {
    studentId: item.studentId,
    fullName: item.fullName,
    className: item.className || "",
    city: item.city || "",
    email: item.email || "",
    phone: item.phone || "",
    memberStatus: item.memberStatus,
    accessTier: item.accessTier,
    program: item.program,
    billingPeriod: item.billingPeriod,
    billingStatus: item.billingStatus || "",
    initialPaymentStatus: item.initialPaymentStatus || "",
    affiliateStatus: item.affiliateStatus,
    entitlementHealth: getEntitlementHealth(item),
    mismatchReasons: getMismatchReasons(item),
    ebookFree: item.ebookFree,
    ecourseAccess: item.ecourseAccess,
    hafalanHistoryAccess: item.hafalanHistoryAccess,
    heatmapAccess: item.heatmapAccess,
    affiliateAccess: item.affiliateAccess,
    webinarRecordingAccess: item.webinarRecordingAccess,
    updatedAt: item.updatedAt,
  };
}

function buildSummary(items: EntitlementItem[]): EntitlementSummary {
  return {
    totalMembers: items.length,
    totalHealthy: items.filter((item) => item.entitlementHealth === "healthy").length,
    totalNeedsUpgrade: items.filter((item) => item.entitlementHealth === "needs_upgrade").length,
    totalAccessLeak: items.filter((item) => item.entitlementHealth === "access_leak").length,
    totalReview: items.filter((item) => item.entitlementHealth === "review").length,
    totalWithEbook: items.filter((item) => item.ebookFree).length,
    totalWithEcourse: items.filter((item) => item.ecourseAccess).length,
    totalWithHeatmap: items.filter((item) => item.heatmapAccess).length,
    totalWithAffiliate: items.filter((item) => item.affiliateAccess).length,
    totalWithWebinar: items.filter((item) => item.webinarRecordingAccess).length,
  };
}

function buildResponse(memberItems: MemberListItem[]): EntitlementResponse {
  const items = memberItems
    .map(toEntitlementItem)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"));

  return {
    ok: true,
    items,
    summary: buildSummary(items),
  };
}

function normalizeUpdates(
  raw: Partial<EntitlementFlags> | undefined,
): Partial<EntitlementFlags> {
  if (!raw) return {};

  const normalized: Partial<EntitlementFlags> = {};
  const keys: EntitlementEditableField[] = [
    "ebookFree",
    "ecourseAccess",
    "hafalanHistoryAccess",
    "heatmapAccess",
    "affiliateAccess",
    "webinarRecordingAccess",
  ];

  for (const key of keys) {
    if (typeof raw[key] === "boolean") {
      normalized[key] = raw[key];
    }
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
            : "Gagal mengambil data entitlements.",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as EntitlementPatchBody;
    const studentIds = Array.isArray(body.studentIds)
      ? body.studentIds.filter(
          (id): id is string => typeof id === "string" && clean(id).length > 0,
        )
      : [];

    const updates = normalizeUpdates(body.updates);
    const actorName = clean(body.actorName) || "admin";

    if (!studentIds.length) {
      return NextResponse.json(
        {
          ok: false,
          message: "Pilih minimal 1 member.",
        },
        { status: 400 },
      );
    }

    if (!Object.keys(updates).length) {
      return NextResponse.json(
        {
          ok: false,
          message: "Tidak ada perubahan entitlement yang dikirim.",
        },
        { status: 400 },
      );
    }

    const db = getDb();
    const batch = db.batch();

    for (const studentId of studentIds) {
      const ref = memberEntitlementsCollection().doc(studentId);

      batch.set(
        ref,
        {
          studentId,
          ...updates,
          updatedAt: nowIso(),
          updatedBy: actorName,
          lastManualEntitlementUpdateAt: FieldValue.serverTimestamp(),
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
      message: `${studentIds.length} member berhasil diupdate entitlement-nya.`,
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
            : "Gagal update entitlements.",
      },
      { status: 500 },
    );
  }
}