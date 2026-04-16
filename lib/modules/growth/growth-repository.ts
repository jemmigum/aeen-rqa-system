import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  AffiliateLead,
  GrowthOverview,
  ReferralLead,
  StudentGrowthOverview,
  UpsellOffer,
} from "@/types/growth";
import {
  buildGrowthOverview,
  buildStudentGrowthOverview,
  DEFAULT_UPSELL_OFFERS,
  sortAffiliates,
  sortReferrals,
  sortUpsells,
} from "@/lib/modules/growth/growth-helpers";

type RawDoc = Record<string, unknown> & { id?: string };

function toIso(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
    return value;
  }

  if (
    value &&
    typeof value === "object" &&
    "toDate" in (value as Record<string, unknown>) &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  return "";
}

function toNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function normalizeReferral(doc: RawDoc): ReferralLead {
  return {
    id: String(doc.id || ""),
    studentId: String(doc["studentId"] || ""),
    parentName: String(doc["parentName"] || ""),
    referredName: String(doc["referredName"] || ""),
    referredPhone: String(doc["referredPhone"] || ""),
    referredProgramInterest: String(doc["referredProgramInterest"] || ""),
    status: String(doc["status"] || "new") as ReferralLead["status"],
    notes: String(doc["notes"] || ""),
    createdAt: toIso(doc["createdAt"] || ""),
    updatedAt: toIso(doc["updatedAt"] || ""),
  };
}

function normalizeAffiliate(doc: RawDoc): AffiliateLead {
  return {
    id: String(doc.id || ""),
    affiliateName: String(doc["affiliateName"] || ""),
    affiliateCode: String(doc["affiliateCode"] || ""),
    leadName: String(doc["leadName"] || ""),
    leadPhone: String(doc["leadPhone"] || ""),
    productType: String(doc["productType"] || "ecourse") as AffiliateLead["productType"],
    status: String(doc["status"] || "new") as AffiliateLead["status"],
    commissionAmount: toNumber(doc["commissionAmount"] || 0),
    createdAt: toIso(doc["createdAt"] || ""),
    updatedAt: toIso(doc["updatedAt"] || ""),
  };
}

function normalizeUpsell(doc: RawDoc): UpsellOffer {
  return {
    id: String(doc.id || ""),
    type: String(doc["type"] || "ecourse") as UpsellOffer["type"],
    title: String(doc["title"] || ""),
    description: String(doc["description"] || ""),
    priceLabel: String(doc["priceLabel"] || ""),
    ctaLabel: String(doc["ctaLabel"] || ""),
    targetSegment: String(doc["targetSegment"] || "general") as UpsellOffer["targetSegment"],
    isActive: Boolean(doc["isActive"]),
    createdAt: toIso(doc["createdAt"] || ""),
    updatedAt: toIso(doc["updatedAt"] || ""),
  };
}

async function listCollection(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID,
  limit = 500
) {
  if (!isAdminConfigured()) {
    return [] as RawDoc[];
  }

  const collectionRef = getServerCollectionRef(collectionName, tenantId);
  if (!collectionRef) {
    return [] as RawDoc[];
  }

  const snapshot = await collectionRef.limit(limit).get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as RawDoc),
  }));
}

export async function seedDefaultUpsellsIfMissing(
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return;
  }

  const existing = await listCollection("growthUpsells", tenantId, 50);
  if (existing.length > 0) {
    return;
  }

  const now = new Date().toISOString();

  await Promise.all(
    DEFAULT_UPSELL_OFFERS.map(async (item) => {
      const ref = getServerDocRef("growthUpsells", item.id, tenantId);
      if (!ref) return;

      await ref.set(
        {
          ...item,
          createdAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
    })
  );
}

export async function listGrowthReferrals(
  tenantId = DEFAULT_TENANT_ID
): Promise<ReferralLead[]> {
  const items = await listCollection("growthReferrals", tenantId, 500);
  return sortReferrals(items.map(normalizeReferral));
}

export async function listGrowthAffiliateLeads(
  tenantId = DEFAULT_TENANT_ID
): Promise<AffiliateLead[]> {
  const items = await listCollection("growthAffiliateLeads", tenantId, 500);
  return sortAffiliates(items.map(normalizeAffiliate));
}

export async function listGrowthUpsells(
  tenantId = DEFAULT_TENANT_ID
): Promise<UpsellOffer[]> {
  await seedDefaultUpsellsIfMissing(tenantId);

  const items = await listCollection("growthUpsells", tenantId, 100);

  if (items.length === 0) {
    return sortUpsells(DEFAULT_UPSELL_OFFERS);
  }

  return sortUpsells(items.map(normalizeUpsell));
}

export async function getGrowthOverview(
  tenantId = DEFAULT_TENANT_ID
): Promise<GrowthOverview> {
  const [referrals, affiliates, upsells] = await Promise.all([
    listGrowthReferrals(tenantId),
    listGrowthAffiliateLeads(tenantId),
    listGrowthUpsells(tenantId),
  ]);

  return buildGrowthOverview({
    referrals,
    affiliates,
    upsells,
  });
}

export async function createGrowthReferral(params: {
  studentId?: string;
  parentName: string;
  referredName: string;
  referredPhone?: string;
  referredProgramInterest?: string;
  notes?: string;
  tenantId?: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const now = new Date().toISOString();
  const id = `ref-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const referral: ReferralLead = {
    id,
    studentId: params.studentId || "",
    parentName: params.parentName,
    referredName: params.referredName,
    referredPhone: params.referredPhone || "",
    referredProgramInterest: params.referredProgramInterest || "",
    status: "new",
    notes: params.notes || "",
    createdAt: now,
    updatedAt: now,
  };

  if (isAdminConfigured()) {
    const ref = getServerDocRef("growthReferrals", id, tenantId);
    if (ref) {
      await ref.set(referral, { merge: true });
    }
  }

  return referral;
}

export async function createGrowthAffiliateLead(params: {
  affiliateName: string;
  affiliateCode: string;
  leadName: string;
  leadPhone?: string;
  productType: AffiliateLead["productType"];
  commissionAmount?: number;
  tenantId?: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const now = new Date().toISOString();
  const id = `aff-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const affiliate: AffiliateLead = {
    id,
    affiliateName: params.affiliateName,
    affiliateCode: params.affiliateCode,
    leadName: params.leadName,
    leadPhone: params.leadPhone || "",
    productType: params.productType,
    status: "new",
    commissionAmount: params.commissionAmount || 0,
    createdAt: now,
    updatedAt: now,
  };

  if (isAdminConfigured()) {
    const ref = getServerDocRef("growthAffiliateLeads", id, tenantId);
    if (ref) {
      await ref.set(affiliate, { merge: true });
    }
  }

  return affiliate;
}

export async function getStudentGrowthOverview(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentGrowthOverview> {
  const [referrals, upsells] = await Promise.all([
    listGrowthReferrals(tenantId),
    listGrowthUpsells(tenantId),
  ]);

  return buildStudentGrowthOverview({
    studentId,
    referrals,
    upsells,
  });
}