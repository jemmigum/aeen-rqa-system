import type {
  AffiliateLead,
  GrowthOverview,
  ReferralLead,
  StudentGrowthOverview,
  UpsellOffer,
} from "@/types/growth";

export const DEFAULT_UPSELL_OFFERS: UpsellOffer[] = [
  {
    id: "upsell-rqa-main",
    type: "rqa",
    title: "Upgrade ke Rumah Quran AEEN",
    description:
      "Pendampingan tahfizh yang lebih intensif untuk menjaga ritme setoran, murajaah, dan progres hafalan.",
    priceLabel: "Mulai dari program aktif RQA",
    ctaLabel: "Lihat Program RQA",
    targetSegment: "parent",
    isActive: true,
  },
  {
    id: "upsell-ecourse-main",
    type: "ecourse",
    title: "Ambil eCourse Metode TES",
    description:
      "Belajar rumus dan strategi hafalan secara mandiri dengan materi digital yang bisa diputar ulang.",
    priceLabel: "Harga eCourse aktif",
    ctaLabel: "Buka eCourse",
    targetSegment: "general",
    isActive: true,
  },
  {
    id: "upsell-webinar-main",
    type: "webinar",
    title: "Ikut Webinar Tahfizh AEEN",
    description:
      "Webinar berkala untuk orang tua dan peserta yang ingin menjaga motivasi dan strategi hafalan.",
    priceLabel: "Harga webinar aktif",
    ctaLabel: "Lihat Webinar",
    targetSegment: "parent",
    isActive: true,
  },
];

export function sortReferrals(items: ReferralLead[]) {
  return [...items].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""), "id")
  );
}

export function sortAffiliates(items: AffiliateLead[]) {
  return [...items].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""), "id")
  );
}

export function sortUpsells(items: UpsellOffer[]) {
  return [...items].sort((a, b) =>
    String(a.title || "").localeCompare(String(b.title || ""), "id")
  );
}

export function buildGrowthOverview(params: {
  referrals: ReferralLead[];
  affiliates: AffiliateLead[];
  upsells: UpsellOffer[];
}): GrowthOverview {
  return {
    totalReferrals: params.referrals.length,
    convertedReferrals: params.referrals.filter((item) => item.status === "converted").length,
    totalAffiliateLeads: params.affiliates.length,
    convertedAffiliateLeads: params.affiliates.filter((item) => item.status === "converted").length,
    totalActiveUpsells: params.upsells.filter((item) => item.isActive).length,
  };
}

export function buildStudentGrowthOverview(params: {
  studentId: string;
  referrals: ReferralLead[];
  upsells: UpsellOffer[];
}): StudentGrowthOverview {
  const referralLeads = sortReferrals(
    params.referrals.filter((item) => item.studentId === params.studentId)
  );

  const activeUpsells = sortUpsells(
    params.upsells.filter((item) => item.isActive)
  );

  return {
    studentId: params.studentId,
    referralCount: referralLeads.length,
    convertedReferralCount: referralLeads.filter((item) => item.status === "converted").length,
    activeUpsells,
    referralLeads,
  };
}