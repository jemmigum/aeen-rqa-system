import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerDocRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  TenantBillingSettings,
  TenantBrandingSettings,
  TenantClassOpsSettings,
  TenantFeatureFlags,
  TenantGeneralSettings,
  TenantHonorSettings,
  TenantNotificationSettings,
  TenantReminderSettings,
  TenantSettingsBundle,
  TenantSettingsSectionKey,
  TenantSettingsSectionMap,
} from "@/types/tenant-settings";

function nowIso() {
  return new Date().toISOString();
}

function getDefaultGeneral(tenantId = DEFAULT_TENANT_ID): TenantGeneralSettings {
  return {
    tenantId,
    institutionName: "AEEN Main",
    institutionCode: "aeen-main",
    contactEmail: "admin@aeen.local",
    contactPhone: "",
    timezone: "Asia/Jakarta",
    defaultProgramLabel: "Rumah Quran AEEN",
    defaultZoomLink: "",
    globalNotes: "",
    updatedAt: nowIso(),
  };
}

function getDefaultBranding(
  tenantId = DEFAULT_TENANT_ID
): TenantBrandingSettings {
  return {
    tenantId,
    logoUrl: "",
    primaryColor: "#25869a",
    accentColor: "#fbad3f",
    supportWhatsapp: "",
    supportInstagram: "",
    heroTitle: "Hafal Quran Mudah untuk Orang Sibuk",
    heroSubtitle:
      "Sistem operasional tahfizh yang membantu admin, guru, dan ortu berjalan lebih rapi.",
    updatedAt: nowIso(),
  };
}

function getDefaultBilling(tenantId = DEFAULT_TENANT_ID): TenantBillingSettings {
  return {
    tenantId,
    registrationFeeDefault: 150000,
    monthlyFeeDefault: 300000,
    dueDayOfMonth: 10,
    gracePeriodDays: 3,
    enablePartialPayment: true,
    enableXendit: false,
    xenditExternalIdPrefix: "AEEN",
    paymentNotes: "",
    updatedAt: nowIso(),
  };
}

function getDefaultHonor(tenantId = DEFAULT_TENANT_ID): TenantHonorSettings {
  return {
    tenantId,
    defaultHonorPerSession: 50000,
    defaultHonorPerUnit: 10000,
    autoApproveBelowUnits: 2,
    payoutDayOfMonth: 28,
    requireAdminApproval: true,
    notes: "",
    updatedAt: nowIso(),
  };
}

function getDefaultReminders(
  tenantId = DEFAULT_TENANT_ID
): TenantReminderSettings {
  return {
    tenantId,
    unpaidReminderEnabled: true,
    unpaidReminderDayOffsets: [0, 3, 7],
    missingReportReminderEnabled: true,
    missingReportDelayMinutes: 90,
    studentRiskReminderEnabled: true,
    studentRiskMinScore: 70,
    retryAttempts: 3,
    notes: "",
    updatedAt: nowIso(),
  };
}

function getDefaultFeatures(tenantId = DEFAULT_TENANT_ID): TenantFeatureFlags {
  return {
    tenantId,
    parentPortalEnabled: true,
    growthEngineEnabled: true,
    automationEngineEnabled: true,
    honorSystemEnabled: true,
    billingSystemEnabled: true,
    decisionEngineEnabled: true,
    schedulerEnabled: true,
    updatedAt: nowIso(),
  };
}

function getDefaultClassOps(
  tenantId = DEFAULT_TENANT_ID
): TenantClassOpsSettings {
  return {
    tenantId,
    defaultSessionDurationMinutes: 60,
    defaultClassCapacity: 10,
    minHealthyClassCapacity: 6,
    maxHealthyClassCapacity: 12,
    autoAssignTeacherEnabled: false,
    allowClassMergeRecommendation: true,
    allowClassSplitRecommendation: true,
    defaultZoomLinkMode: "general",
    updatedAt: nowIso(),
  };
}

function getDefaultNotifications(
  tenantId = DEFAULT_TENANT_ID
): TenantNotificationSettings {
  return {
    tenantId,
    whatsappEnabled: false,
    emailEnabled: false,
    inAppEnabled: true,
    sendPaymentReceipt: true,
    sendReminderCopyToAdmin: true,
    sendHonorStatusToTeacher: true,
    adminDigestEnabled: true,
    adminDigestHour: 7,
    notes: "",
    updatedAt: nowIso(),
  };
}

function getDefaultSection<K extends TenantSettingsSectionKey>(
  section: K,
  tenantId = DEFAULT_TENANT_ID
): TenantSettingsSectionMap[K] {
  switch (section) {
    case "general":
      return getDefaultGeneral(tenantId) as TenantSettingsSectionMap[K];
    case "branding":
      return getDefaultBranding(tenantId) as TenantSettingsSectionMap[K];
    case "billing":
      return getDefaultBilling(tenantId) as TenantSettingsSectionMap[K];
    case "honor":
      return getDefaultHonor(tenantId) as TenantSettingsSectionMap[K];
    case "reminders":
      return getDefaultReminders(tenantId) as TenantSettingsSectionMap[K];
    case "features":
      return getDefaultFeatures(tenantId) as TenantSettingsSectionMap[K];
    case "classOps":
      return getDefaultClassOps(tenantId) as TenantSettingsSectionMap[K];
    case "notifications":
      return getDefaultNotifications(tenantId) as TenantSettingsSectionMap[K];
    default:
      return getDefaultGeneral(tenantId) as TenantSettingsSectionMap[K];
  }
}

export async function getTenantSettingSection<K extends TenantSettingsSectionKey>(
  section: K,
  tenantId = DEFAULT_TENANT_ID
): Promise<TenantSettingsSectionMap[K]> {
  const fallback = getDefaultSection(section, tenantId);

  if (!isAdminConfigured()) {
    return fallback;
  }

  const ref = getServerDocRef("settings", section, tenantId);
  if (!ref) {
    return fallback;
  }

  const snap = await ref.get();
  if (!snap.exists) {
    return fallback;
  }

  const raw = snap.data() as Partial<TenantSettingsSectionMap[K]>;

  return {
    ...fallback,
    ...raw,
    tenantId,
  };
}

export async function getTenantSettingsBundle(
  tenantId = DEFAULT_TENANT_ID
): Promise<TenantSettingsBundle> {
  const [
    general,
    branding,
    billing,
    honor,
    reminders,
    features,
    classOps,
    notifications,
  ] = await Promise.all([
    getTenantSettingSection("general", tenantId),
    getTenantSettingSection("branding", tenantId),
    getTenantSettingSection("billing", tenantId),
    getTenantSettingSection("honor", tenantId),
    getTenantSettingSection("reminders", tenantId),
    getTenantSettingSection("features", tenantId),
    getTenantSettingSection("classOps", tenantId),
    getTenantSettingSection("notifications", tenantId),
  ]);

  return {
    general,
    branding,
    billing,
    honor,
    reminders,
    features,
    classOps,
    notifications,
    generatedAt: nowIso(),
  };
}

export async function upsertTenantSettingSection<
  K extends TenantSettingsSectionKey
>(
  section: K,
  payload: Partial<TenantSettingsSectionMap[K]>,
  tenantId = DEFAULT_TENANT_ID
): Promise<{
  ok: true;
  tenantId: string;
  section: K;
  mode: "firestore" | "mock";
  data: TenantSettingsSectionMap[K];
}> {
  const previous = await getTenantSettingSection(section, tenantId);

  const nextData = {
    ...previous,
    ...payload,
    tenantId,
    updatedAt: nowIso(),
  } as TenantSettingsSectionMap[K];

  if (!isAdminConfigured()) {
    return {
      ok: true,
      tenantId,
      section,
      mode: "mock",
      data: nextData,
    };
  }

  const ref = getServerDocRef("settings", section, tenantId);
  if (!ref) {
    return {
      ok: true,
      tenantId,
      section,
      mode: "mock",
      data: nextData,
    };
  }

  await ref.set(nextData, { merge: true });

  return {
    ok: true,
    tenantId,
    section,
    mode: "firestore",
    data: nextData,
  };
}