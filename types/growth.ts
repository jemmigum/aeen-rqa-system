export type GrowthReferralStatus =
  | "new"
  | "contacted"
  | "converted"
  | "rejected";

export type GrowthAffiliateStatus =
  | "new"
  | "qualified"
  | "converted"
  | "paid";

export type GrowthUpsellType = "rqa" | "ecourse" | "webinar";

export type ReferralLead = {
  id: string;
  studentId?: string;
  parentName: string;
  referredName: string;
  referredPhone?: string;
  referredProgramInterest?: string;
  status: GrowthReferralStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type AffiliateLead = {
  id: string;
  affiliateName: string;
  affiliateCode: string;
  leadName: string;
  leadPhone?: string;
  productType: GrowthUpsellType;
  status: GrowthAffiliateStatus;
  commissionAmount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type UpsellOffer = {
  id: string;
  type: GrowthUpsellType;
  title: string;
  description: string;
  priceLabel: string;
  ctaLabel: string;
  targetSegment: "parent" | "student" | "general";
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type StudentGrowthOverview = {
  studentId: string;
  referralCount: number;
  convertedReferralCount: number;
  activeUpsells: UpsellOffer[];
  referralLeads: ReferralLead[];
};

export type GrowthOverview = {
  totalReferrals: number;
  convertedReferrals: number;
  totalAffiliateLeads: number;
  convertedAffiliateLeads: number;
  totalActiveUpsells: number;
};

export type GrowthOverviewResponse = {
  ok: boolean;
  overview: GrowthOverview;
};

export type GrowthReferralListResponse = {
  ok: boolean;
  referrals: ReferralLead[];
};

export type GrowthAffiliateListResponse = {
  ok: boolean;
  affiliates: AffiliateLead[];
};

export type GrowthUpsellListResponse = {
  ok: boolean;
  upsells: UpsellOffer[];
};

export type StudentGrowthOverviewResponse = {
  ok: boolean;
  overview: StudentGrowthOverview;
};

export type GrowthReferralMutationResponse = {
  ok: boolean;
  message: string;
  referral: ReferralLead;
};

export type GrowthAffiliateMutationResponse = {
  ok: boolean;
  message: string;
  affiliate: AffiliateLead;
};