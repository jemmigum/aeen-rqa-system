import "server-only";

import fs from "node:fs";
import path from "node:path";
import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import {
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";
import type {
  AccessTier,
  AffiliateStatus,
  BillingPeriod,
  MemberAccessRecord,
  MemberEntitlementRecord,
  MemberListItem,
  MemberListResponse,
  MemberListSummary,
  MemberStatus,
  ProgramCode,
  StudentLiteRecord,
} from "@/types/member";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type ServiceAccountShape = {
  project_id: string;
  client_email: string;
  private_key: string;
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
      const serviceAccount = loadServiceAccount();
      adminApp = initializeApp({
        credential: cert(serviceAccount),
      });
    }
  }

  adminDb = getFirestore(adminApp);
  return adminDb;
}

function studentsCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/students`);
}

function memberAccessCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/memberAccess`);
}

function memberEntitlementsCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/memberEntitlements`);
}

function normalizeProgram(value: unknown): ProgramCode {
  if (typeof value !== "string") return "UNKNOWN";
  const v = value.trim().toUpperCase();

  if (v === "RQA") return "RQA";
  if (v === "LITE") return "LITE";
  if (v === "TNO") return "TNO";
  if (v === "OSHA") return "OSHA";

  return "UNKNOWN";
}

function normalizeBillingPeriod(value: unknown): BillingPeriod {
  if (typeof value !== "string") return "unknown";
  const v = value.trim().toLowerCase();

  if (["bulanan", "monthly", "bulan"].includes(v)) return "monthly";
  if (["3 bulanan", "quarterly", "3bulan", "triwulan"].includes(v))
    return "quarterly";
  if (["semester", "semesteran"].includes(v)) return "semester";
  if (["tahunan", "yearly", "annual"].includes(v)) return "yearly";

  return "unknown";
}

function normalizeMemberStatus(value: unknown): MemberStatus {
  if (typeof value !== "string") return "inactive";
  const v = value.trim().toLowerCase();

  if (
    v === "active" ||
    v === "active_candidate" ||
    v === "inactive" ||
    v === "alumni" ||
    v === "lead" ||
    v === "paused" ||
    v === "archived"
  ) {
    return v as MemberStatus;
  }

  return "inactive";
}

function normalizeAccessTier(value: unknown): AccessTier {
  if (typeof value !== "string") return "basic";
  const v = value.trim().toLowerCase();

  if (
    v === "basic" ||
    v === "candidate" ||
    v === "active" ||
    v === "premium" ||
    v === "internal"
  ) {
    return v as AccessTier;
  }

  return "basic";
}

function normalizeAffiliateStatus(value: unknown): AffiliateStatus {
  if (typeof value !== "string") return "eligible";
  const v = value.trim().toLowerCase();

  if (
    v === "eligible" ||
    v === "active" ||
    v === "inactive" ||
    v === "blocked"
  ) {
    return v as AffiliateStatus;
  }

  return "eligible";
}

function normalizeStudent(
  id: string,
  raw: Record<string, unknown>,
): StudentLiteRecord {
  return {
    id,
    legacyId: typeof raw.legacyId === "string" ? raw.legacyId : "",
    fullName:
      typeof raw.fullName === "string" && raw.fullName.trim()
        ? raw.fullName
        : typeof raw.name === "string" && raw.name.trim()
          ? raw.name
          : id,
    email: typeof raw.email === "string" ? raw.email : "",
    phone: typeof raw.phone === "string" ? raw.phone : "",
    gender: typeof raw.gender === "string" ? raw.gender : "",
    city: typeof raw.city === "string" ? raw.city : "",
    className: typeof raw.className === "string" ? raw.className : "",
    program: typeof raw.program === "string" ? raw.program : "",
    durationType: typeof raw.durationType === "string" ? raw.durationType : "",
    initialPaymentStatus:
      typeof raw.initialPaymentStatus === "string"
        ? raw.initialPaymentStatus
        : "",
    preferredDay: typeof raw.preferredDay === "string" ? raw.preferredDay : "",
    preferredTime:
      typeof raw.preferredTime === "string" ? raw.preferredTime : "",
    registrationDate:
      typeof raw.registrationDate === "string" ? raw.registrationDate : "",
    paymentDate: typeof raw.paymentDate === "string" ? raw.paymentDate : "",
    billing:
      typeof raw.billing === "object" && raw.billing !== null
        ? (raw.billing as StudentLiteRecord["billing"])
        : {},
    attendanceSummary:
      typeof raw.attendanceSummary === "object" && raw.attendanceSummary !== null
        ? (raw.attendanceSummary as StudentLiteRecord["attendanceSummary"])
        : {},
    tahfizh:
      typeof raw.tahfizh === "object" && raw.tahfizh !== null
        ? (raw.tahfizh as StudentLiteRecord["tahfizh"])
        : {},
    murajaah:
      typeof raw.murajaah === "object" && raw.murajaah !== null
        ? (raw.murajaah as StudentLiteRecord["murajaah"])
        : {},
    source:
      typeof raw.source === "object" && raw.source !== null
        ? (raw.source as StudentLiteRecord["source"])
        : {},
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : nowIso(),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : nowIso(),
  };
}

function normalizeMemberAccess(
  id: string,
  raw: Record<string, unknown> | null | undefined,
  student: StudentLiteRecord,
): MemberAccessRecord {
  const initialPaymentStatus =
    (student.initialPaymentStatus || "").trim().toLowerCase();

  const fallbackStatus: MemberStatus =
    initialPaymentStatus === "done" ? "active_candidate" : "inactive";

  return {
    id,
    studentId:
      typeof raw?.studentId === "string" ? raw.studentId : student.id,
    memberStatus: normalizeMemberStatus(raw?.memberStatus ?? fallbackStatus),
    accessTier: normalizeAccessTier(
      raw?.accessTier ?? (fallbackStatus === "active_candidate" ? "candidate" : "basic"),
    ),
    activeProgram: normalizeProgram(raw?.activeProgram ?? student.program),
    billingPeriod: normalizeBillingPeriod(
      raw?.billingPeriod ?? student.durationType,
    ),
    activationSource:
      typeof raw?.activationSource === "string" ? raw.activationSource : "",
    accessStartAt:
      typeof raw?.accessStartAt === "string" ? raw.accessStartAt : null,
    accessEndAt:
      typeof raw?.accessEndAt === "string" ? raw.accessEndAt : null,
    lastActivationAt:
      typeof raw?.lastActivationAt === "string" ? raw.lastActivationAt : null,
    affiliateStatus: normalizeAffiliateStatus(raw?.affiliateStatus),
    createdAt: typeof raw?.createdAt === "string" ? raw.createdAt : nowIso(),
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : nowIso(),
  };
}

function normalizeEntitlements(
  id: string,
  raw: Record<string, unknown> | null | undefined,
): MemberEntitlementRecord {
  return {
    id,
    studentId: typeof raw?.studentId === "string" ? raw.studentId : id,
    ebookFree: Boolean(raw?.ebookFree ?? true),
    ecourseAccess: Boolean(raw?.ecourseAccess ?? false),
    hafalanHistoryAccess: Boolean(raw?.hafalanHistoryAccess ?? false),
    heatmapAccess: Boolean(raw?.heatmapAccess ?? false),
    affiliateAccess: Boolean(raw?.affiliateAccess ?? true),
    webinarRecordingAccess: Boolean(raw?.webinarRecordingAccess ?? false),
    createdAt: typeof raw?.createdAt === "string" ? raw.createdAt : nowIso(),
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : nowIso(),
  };
}

function buildSummary(items: MemberListItem[]): MemberListSummary {
  const byProgramMap = new Map<ProgramCode, number>();

  for (const item of items) {
    byProgramMap.set(item.program, (byProgramMap.get(item.program) || 0) + 1);
  }

  return {
    totalMembers: items.length,
    totalActive: items.filter((item) => item.memberStatus === "active").length,
    totalInactive: items.filter((item) => item.memberStatus === "inactive").length,
    totalCandidate: items.filter((item) => item.memberStatus === "active_candidate")
      .length,
    totalAffiliateEligible: items.filter((item) => item.affiliateAccess).length,
    totalWithFreeEbook: items.filter((item) => item.ebookFree).length,
    totalWithHeatmapAccess: items.filter((item) => item.heatmapAccess).length,
    totalWithEcourseAccess: items.filter((item) => item.ecourseAccess).length,
    byProgram: Array.from(byProgramMap.entries())
      .map(([program, total]) => ({ program, total }))
      .sort((a, b) => b.total - a.total),
  };
}

export async function listMembers(): Promise<MemberListResponse> {
  const [studentsSnap, accessSnap, entitlementsSnap] = await Promise.all([
    studentsCollection().limit(5000).get(),
    memberAccessCollection().limit(5000).get(),
    memberEntitlementsCollection().limit(5000).get(),
  ]);

  const accessMap = new Map<string, Record<string, unknown>>();
  for (const doc of accessSnap.docs) {
    if (doc.id === "_meta") continue;
    accessMap.set(doc.id, doc.data() as Record<string, unknown>);
  }

  const entitlementMap = new Map<string, Record<string, unknown>>();
  for (const doc of entitlementsSnap.docs) {
    if (doc.id === "_meta") continue;
    entitlementMap.set(doc.id, doc.data() as Record<string, unknown>);
  }

  const items: MemberListItem[] = studentsSnap.docs.map((doc) => {
    const student = normalizeStudent(
      doc.id,
      doc.data() as Record<string, unknown>,
    );
    const access = normalizeMemberAccess(
      doc.id,
      accessMap.get(doc.id),
      student,
    );
    const entitlements = normalizeEntitlements(
      doc.id,
      entitlementMap.get(doc.id),
    );

    return {
      id: doc.id,
      studentId: student.id,
      fullName: student.fullName,
      email: student.email || "",
      phone: student.phone || "",
      city: student.city || "",
      className: student.className || "",
      program: access.activeProgram,
      rawProgram: student.program || "",
      memberStatus: access.memberStatus,
      accessTier: access.accessTier,
      affiliateStatus: access.affiliateStatus,
      billingPeriod: access.billingPeriod,
      billingStatus: student.billing?.currentStatus || "",
      nextDueDate: student.billing?.nextDueDate || "",
      initialPaymentStatus: student.initialPaymentStatus || "",
      ebookFree: entitlements.ebookFree,
      ecourseAccess: entitlements.ecourseAccess,
      hafalanHistoryAccess: entitlements.hafalanHistoryAccess,
      heatmapAccess: entitlements.heatmapAccess,
      affiliateAccess: entitlements.affiliateAccess,
      webinarRecordingAccess: entitlements.webinarRecordingAccess,
      attendanceAttended: Number(student.attendanceSummary?.attended || 0),
      attendanceNoShow: Number(student.attendanceSummary?.noShow || 0),
      attendanceRemaining: Number(student.attendanceSummary?.remaining || 0),
      tahfizhLatest: student.tahfizh?.latest || "",
      tahfizhNextTarget: student.tahfizh?.nextTarget || "",
      registrationDate: student.registrationDate || "",
      paymentDate: student.paymentDate || "",
      accessStartAt: access.accessStartAt,
      accessEndAt: access.accessEndAt,
      createdAt: student.createdAt,
      updatedAt: student.updatedAt,
    };
  });

  const summary = buildSummary(items);

  return {
    ok: true,
    items: items.sort((a, b) =>
      a.fullName.localeCompare(b.fullName, "id"),
    ),
    summary,
  };
}