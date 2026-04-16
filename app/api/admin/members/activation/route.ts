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
  AffiliateStatus,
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

type ActivationPriority = "high" | "medium" | "low";
type ActivationMode = "activate" | "reactivate";
type RecommendedAction = "activate_now" | "review_first" | "reactivate";

type ActivationItem = {
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  memberStatus: MemberStatus;
  accessTier: AccessTier;
  program: ProgramCode;
  billingPeriod: BillingPeriod;
  billingStatus: string;
  initialPaymentStatus: string;
  nextDueDate: string;
  affiliateStatus: AffiliateStatus;
  activationPriority: ActivationPriority;
  recommendedAction: RecommendedAction;
  reasons: string[];
};

type ActivationListResponse = {
  ok: boolean;
  summary: {
    totalCandidates: number;
    totalReadyNow: number;
    totalNeedReview: number;
    totalInactiveReactivationPool: number;
    byPriority: {
      high: number;
      medium: number;
      low: number;
    };
  };
  items: ActivationItem[];
  reactivationPool: ActivationItem[];
  recentlyActive: ActivationItem[];
  message?: string;
};

type ActivationRequestBody = {
  studentIds?: string[];
  mode?: ActivationMode;
  actorName?: string;
};

let adminApp: App | null = null;
let adminDb: Firestore | null = null;

function nowIso() {
  return new Date().toISOString();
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

function memberEntitlementsCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/memberEntitlements`);
}

function clean(value?: string | null) {
  return (value || "").trim();
}

function lower(value?: string | null) {
  return clean(value).toLowerCase();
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

function buildReasons(item: MemberListItem): string[] {
  const reasons: string[] = [];

  if (isPaidLike(item)) {
    reasons.push("Pembayaran awal atau billing sudah terdeteksi sehat.");
  }

  if (item.program !== "UNKNOWN") {
    reasons.push(`Program terdeteksi: ${item.program}.`);
  }

  if (item.billingPeriod !== "unknown") {
    reasons.push(`Periode billing terdeteksi: ${item.billingPeriod}.`);
  }

  if (item.affiliateAccess) {
    reasons.push("Akses affiliate tersedia.");
  }

  if (item.ebookFree) {
    reasons.push("Free ebook sudah aktif.");
  }

  if (!reasons.length) {
    reasons.push("Masih perlu review manual admin.");
  }

  return reasons;
}

function getActivationPriority(item: MemberListItem): ActivationPriority {
  const paid = isPaidLike(item);
  const hasProgram = item.program !== "UNKNOWN";
  const hasBillingPeriod = item.billingPeriod !== "unknown";
  const hasClass = clean(item.className).length > 0;

  if (item.memberStatus === "active_candidate" && paid && hasProgram) {
    return "high";
  }

  if (
    item.memberStatus === "inactive" &&
    (item.affiliateAccess || item.ebookFree) &&
    (hasProgram || hasClass || hasBillingPeriod)
  ) {
    return "medium";
  }

  return "low";
}

function getRecommendedAction(item: MemberListItem): RecommendedAction {
  if (item.memberStatus === "inactive") {
    return "reactivate";
  }

  if (item.memberStatus === "active_candidate" && isPaidLike(item)) {
    return "activate_now";
  }

  return "review_first";
}

function toActivationItem(item: MemberListItem): ActivationItem {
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
    nextDueDate: item.nextDueDate || "",
    affiliateStatus: item.affiliateStatus,
    activationPriority: getActivationPriority(item),
    recommendedAction: getRecommendedAction(item),
    reasons: buildReasons(item),
  };
}

function buildActivationData(items: MemberListItem[]): ActivationListResponse {
  const candidateItems = items
    .filter((item) => item.memberStatus === "active_candidate")
    .map(toActivationItem)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"));

  const reactivationPool = items
    .filter(
      (item) =>
        item.memberStatus === "inactive" &&
        (item.affiliateAccess ||
          item.ebookFree ||
          clean(item.initialPaymentStatus).length > 0),
    )
    .map(toActivationItem)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"))
    .slice(0, 50);

  const recentlyActive = items
    .filter((item) => item.memberStatus === "active")
    .sort((a, b) => {
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    })
    .slice(0, 20)
    .map(toActivationItem);

  const byPriority: ActivationListResponse["summary"]["byPriority"] = {
    high: 0,
    medium: 0,
    low: 0,
  };

  for (const item of candidateItems) {
    byPriority[item.activationPriority] += 1;
  }

  return {
    ok: true,
    summary: {
      totalCandidates: candidateItems.length,
      totalReadyNow: candidateItems.filter(
        (item) => item.recommendedAction === "activate_now",
      ).length,
      totalNeedReview: candidateItems.filter(
        (item) => item.recommendedAction === "review_first",
      ).length,
      totalInactiveReactivationPool: reactivationPool.length,
      byPriority,
    },
    items: candidateItems,
    reactivationPool,
    recentlyActive,
  };
}

function buildEntitlementPatch(item: MemberListItem) {
  const paidLike = isPaidLike(item);
  const premiumPrograms = item.program === "RQA" || item.program === "OSHA";

  return {
    studentId: item.studentId,
    ebookFree: true,
    ecourseAccess: paidLike,
    hafalanHistoryAccess: paidLike,
    heatmapAccess: paidLike && premiumPrograms,
    affiliateAccess: true,
    webinarRecordingAccess: paidLike,
    updatedAt: nowIso(),
  };
}

function buildAccessPatch(
  item: MemberListItem,
  mode: ActivationMode,
  actorName: string,
) {
  const timestamp = nowIso();

  return {
    studentId: item.studentId,
    memberStatus: "active" as MemberStatus,
    accessTier:
      item.program === "RQA" || item.program === "OSHA"
        ? ("premium" as AccessTier)
        : ("active" as AccessTier),
    activeProgram: item.program || "UNKNOWN",
    billingPeriod: item.billingPeriod || "unknown",
    activationSource:
      mode === "reactivate"
        ? `manual_reactivation:${actorName}`
        : `manual_activation:${actorName}`,
    accessStartAt: timestamp,
    accessEndAt: null,
    lastActivationAt: timestamp,
    affiliateStatus:
      item.affiliateStatus === "blocked"
        ? ("inactive" as AffiliateStatus)
        : item.affiliateStatus || ("eligible" as AffiliateStatus),
    updatedAt: timestamp,
    activatedBy: actorName,
    activationMode: mode,
  };
}

export async function GET() {
  try {
    const result = await listMembers();
    const payload = buildActivationData(result.items);

    return NextResponse.json(payload);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data activation workspace.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ActivationRequestBody;
    const studentIds = Array.isArray(body.studentIds)
      ? body.studentIds.filter(
          (id): id is string => typeof id === "string" && clean(id).length > 0,
        )
      : [];

    const mode: ActivationMode =
      body.mode === "reactivate" ? "reactivate" : "activate";
    const actorName = clean(body.actorName) || "admin";

    if (!studentIds.length) {
      return NextResponse.json(
        {
          ok: false,
          message: "Pilih minimal 1 student untuk diproses.",
        },
        { status: 400 },
      );
    }

    const memberList = await listMembers();
    const itemMap = new Map(
      memberList.items.map((item) => [item.studentId, item] as const),
    );

    const targets = studentIds
      .map((studentId) => itemMap.get(studentId))
      .filter((item): item is MemberListItem => Boolean(item));

    if (!targets.length) {
      return NextResponse.json(
        {
          ok: false,
          message: "Tidak ada member yang cocok untuk diproses.",
        },
        { status: 404 },
      );
    }

    const db = getDb();
    const batch = db.batch();

    for (const item of targets) {
      const accessRef = memberAccessCollection().doc(item.studentId);
      const entitlementRef = memberEntitlementsCollection().doc(item.studentId);

      batch.set(
        accessRef,
        {
          ...buildAccessPatch(item, mode, actorName),
          createdAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );

      batch.set(
        entitlementRef,
        {
          ...buildEntitlementPatch(item),
          createdAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }

    await batch.commit();

    const refreshed = await listMembers();
    const dashboard = buildActivationData(refreshed.items);

    return NextResponse.json({
      ok: dashboard.ok,
      summary: dashboard.summary,
      items: dashboard.items,
      reactivationPool: dashboard.reactivationPool,
      recentlyActive: dashboard.recentlyActive,
      message: `${targets.length} member berhasil diproses.`,
      processedCount: targets.length,
      processedStudentIds: targets.map((item) => item.studentId),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memproses activation.",
      },
      { status: 500 },
    );
  }
}