export type MemberStatus =
  | "active"
  | "active_candidate"
  | "inactive"
  | "alumni"
  | "lead"
  | "paused"
  | "archived";

export type AccessTier =
  | "basic"
  | "candidate"
  | "active"
  | "premium"
  | "internal";

export type AffiliateStatus =
  | "eligible"
  | "active"
  | "inactive"
  | "blocked";

export type BillingPeriod =
  | "monthly"
  | "quarterly"
  | "semester"
  | "yearly"
  | "unknown";

export type ProgramCode =
  | "RQA"
  | "LITE"
  | "TNO"
  | "OSHA"
  | "UNKNOWN";

export type MemberAccessRecord = {
  id: string;
  studentId: string;
  memberStatus: MemberStatus;
  accessTier: AccessTier;
  activeProgram: ProgramCode;
  billingPeriod: BillingPeriod;
  activationSource?: string;
  accessStartAt?: string | null;
  accessEndAt?: string | null;
  lastActivationAt?: string | null;
  affiliateStatus: AffiliateStatus;
  createdAt?: string;
  updatedAt?: string;
};

export type MemberEntitlementRecord = {
  id: string;
  studentId: string;
  ebookFree: boolean;
  ecourseAccess: boolean;
  hafalanHistoryAccess: boolean;
  heatmapAccess: boolean;
  affiliateAccess: boolean;
  webinarRecordingAccess: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type StudentLiteRecord = {
  id: string;
  legacyId?: string;
  fullName: string;
  email?: string;
  phone?: string;
  gender?: string;
  city?: string;
  className?: string;
  program?: string;
  durationType?: string;
  initialPaymentStatus?: string;
  preferredDay?: string;
  preferredTime?: string;
  registrationDate?: string;
  paymentDate?: string;
  billing?: {
    currentStatus?: string;
    monthlyFee?: string | number;
    nextDueDate?: string;
  };
  attendanceSummary?: {
    attended?: number;
    noShow?: number;
    remaining?: number;
    totalPackage?: number;
  };
  tahfizh?: {
    latest?: string;
    nextTarget?: string;
    note?: string;
    quality?: string;
    teacher?: string;
    updatedAt?: string;
  };
  murajaah?: {
    note?: string;
    pages?: string;
    quality?: string;
    parentName?: string;
    paymentDate?: string;
  };
  source?: {
    importBatch?: string;
    rowNumber?: number;
    sourceName?: string;
    startDate?: string;
    status?: string;
  };
  createdAt?: string;
  updatedAt?: string;
};

export type MemberListItem = {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  className: string;
  program: ProgramCode;
  rawProgram: string;
  memberStatus: MemberStatus;
  accessTier: AccessTier;
  affiliateStatus: AffiliateStatus;
  billingPeriod: BillingPeriod;
  billingStatus: string;
  nextDueDate: string;
  initialPaymentStatus: string;
  ebookFree: boolean;
  ecourseAccess: boolean;
  hafalanHistoryAccess: boolean;
  heatmapAccess: boolean;
  affiliateAccess: boolean;
  webinarRecordingAccess: boolean;
  attendanceAttended: number;
  attendanceNoShow: number;
  attendanceRemaining: number;
  tahfizhLatest: string;
  tahfizhNextTarget: string;
  registrationDate: string;
  paymentDate: string;
  accessStartAt?: string | null;
  accessEndAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type MemberListSummary = {
  totalMembers: number;
  totalActive: number;
  totalInactive: number;
  totalCandidate: number;
  totalAffiliateEligible: number;
  totalWithFreeEbook: number;
  totalWithHeatmapAccess: number;
  totalWithEcourseAccess: number;
  byProgram: Array<{
    program: ProgramCode;
    total: number;
  }>;
};

export type MemberListResponse = {
  ok: boolean;
  items: MemberListItem[];
  summary: MemberListSummary;
  message?: string;
};