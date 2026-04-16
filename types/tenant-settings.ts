export type TenantSettingsSectionKey =
  | "general"
  | "branding"
  | "billing"
  | "honor"
  | "reminders"
  | "features"
  | "classOps"
  | "notifications";

export type TenantGeneralSettings = {
  tenantId: string;
  institutionName: string;
  institutionCode: string;
  contactEmail: string;
  contactPhone: string;
  timezone: string;
  defaultProgramLabel: string;
  defaultZoomLink: string;
  globalNotes: string;
  updatedAt?: string;
};

export type TenantBrandingSettings = {
  tenantId: string;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  supportWhatsapp: string;
  supportInstagram: string;
  heroTitle: string;
  heroSubtitle: string;
  updatedAt?: string;
};

export type TenantBillingSettings = {
  tenantId: string;
  registrationFeeDefault: number;
  monthlyFeeDefault: number;
  dueDayOfMonth: number;
  gracePeriodDays: number;
  enablePartialPayment: boolean;
  enableXendit: boolean;
  xenditExternalIdPrefix: string;
  paymentNotes: string;
  updatedAt?: string;
};

export type TenantHonorSettings = {
  tenantId: string;
  defaultHonorPerSession: number;
  defaultHonorPerUnit: number;
  autoApproveBelowUnits: number;
  payoutDayOfMonth: number;
  requireAdminApproval: boolean;
  notes: string;
  updatedAt?: string;
};

export type TenantReminderSettings = {
  tenantId: string;
  unpaidReminderEnabled: boolean;
  unpaidReminderDayOffsets: number[];
  missingReportReminderEnabled: boolean;
  missingReportDelayMinutes: number;
  studentRiskReminderEnabled: boolean;
  studentRiskMinScore: number;
  retryAttempts: number;
  notes: string;
  updatedAt?: string;
};

export type TenantFeatureFlags = {
  tenantId: string;
  parentPortalEnabled: boolean;
  growthEngineEnabled: boolean;
  automationEngineEnabled: boolean;
  honorSystemEnabled: boolean;
  billingSystemEnabled: boolean;
  decisionEngineEnabled: boolean;
  schedulerEnabled: boolean;
  updatedAt?: string;
};

export type TenantClassOpsSettings = {
  tenantId: string;
  defaultSessionDurationMinutes: number;
  defaultClassCapacity: number;
  minHealthyClassCapacity: number;
  maxHealthyClassCapacity: number;
  autoAssignTeacherEnabled: boolean;
  allowClassMergeRecommendation: boolean;
  allowClassSplitRecommendation: boolean;
  defaultZoomLinkMode: "general" | "class_specific";
  updatedAt?: string;
};

export type TenantNotificationSettings = {
  tenantId: string;
  whatsappEnabled: boolean;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  sendPaymentReceipt: boolean;
  sendReminderCopyToAdmin: boolean;
  sendHonorStatusToTeacher: boolean;
  adminDigestEnabled: boolean;
  adminDigestHour: number;
  notes: string;
  updatedAt?: string;
};

export type TenantSettingsBundle = {
  general: TenantGeneralSettings;
  branding: TenantBrandingSettings;
  billing: TenantBillingSettings;
  honor: TenantHonorSettings;
  reminders: TenantReminderSettings;
  features: TenantFeatureFlags;
  classOps: TenantClassOpsSettings;
  notifications: TenantNotificationSettings;
  generatedAt: string;
};

export type TenantSettingsSectionMap = {
  general: TenantGeneralSettings;
  branding: TenantBrandingSettings;
  billing: TenantBillingSettings;
  honor: TenantHonorSettings;
  reminders: TenantReminderSettings;
  features: TenantFeatureFlags;
  classOps: TenantClassOpsSettings;
  notifications: TenantNotificationSettings;
};

export type TenantSettingsResponse = {
  ok: true;
  tenantId: string;
  data: TenantSettingsBundle;
};

export type TenantSettingsSectionResponse<K extends TenantSettingsSectionKey> = {
  ok: true;
  tenantId: string;
  section: K;
  data: TenantSettingsSectionMap[K];
};

export type TenantSettingsWriteResponse<K extends TenantSettingsSectionKey> = {
  ok: true;
  tenantId: string;
  section: K;
  mode: "firestore" | "mock";
  data: TenantSettingsSectionMap[K];
};