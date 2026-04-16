import type {
  HonorRequestRecord,
  HonorRequestStatus,
  HonorSessionClaimStatus,
  HonorSessionItem,
  TeacherHonorSummary,
} from "@/types/honor";

type UnknownRecord = Record<string, unknown>;

function isObject(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toDateString(value: unknown): string | null {
  if (!value) return null;

  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    isObject(value) &&
    typeof (value as { toDate?: () => Date }).toDate === "function"
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
  }

  if (isObject(value) && typeof value._seconds === "number") {
    const date = new Date(value._seconds * 1000);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }

  return null;
}

export function normalizeHonorClaimStatus(
  value: unknown,
): HonorSessionClaimStatus {
  const raw = toStringOrNull(value)?.toLowerCase();

  if (raw === "requested") return "requested";
  if (raw === "approved") return "approved";
  if (raw === "paid") return "paid";

  return "available";
}

export function normalizeHonorRequestStatus(
  value: unknown,
): HonorRequestStatus {
  const raw = toStringOrNull(value)?.toLowerCase();

  if (raw === "draft") return "draft";
  if (raw === "approved") return "approved";
  if (raw === "rejected") return "rejected";
  if (raw === "paid") return "paid";

  return "requested";
}

export function normalizeHonorSessionItem(
  tenantId: string,
  id: string,
  raw: UnknownRecord,
): HonorSessionItem {
  return {
    id,
    tenantId,
    teacherId:
      toStringOrNull(raw.teacherId) ??
      toStringOrNull(raw.teacherUid) ??
      "unknown-teacher",
    teacherName:
      toStringOrNull(raw.teacherName) ??
      toStringOrNull(raw.ustadzName) ??
      "Guru",
    classId: toStringOrNull(raw.classId),
    className:
      toStringOrNull(raw.className) ??
      toStringOrNull(raw.groupName) ??
      null,
    scheduledDate:
      toDateString(raw.scheduledDate) ??
      toDateString(raw.sessionDate) ??
      toDateString(raw.teachingDate),
    submittedAt:
      toDateString(raw.submittedAt) ?? toDateString(raw.updatedAt) ?? null,
    reportDisciplineStatus:
      toStringOrNull(raw.reportDisciplineStatus) ??
      toStringOrNull(raw.reportingStatus) ??
      null,
    honorEligible: Boolean(raw.honorEligible),
    honorUnitCount: Math.max(0, toNumber(raw.honorUnitCount, 0)),
    claimStatus: normalizeHonorClaimStatus(raw.honorClaimStatus),
    honorRequestId: toStringOrNull(raw.honorRequestId),
  };
}

export function normalizeHonorRequestRecord(
  tenantId: string,
  id: string,
  raw: UnknownRecord,
): HonorRequestRecord {
  return {
    id,
    tenantId,
    teacherId: toStringOrNull(raw.teacherId) ?? "unknown-teacher",
    teacherName: toStringOrNull(raw.teacherName) ?? "Guru",
    sessionIds: Array.isArray(raw.sessionIds)
      ? raw.sessionIds.filter((item): item is string => typeof item === "string")
      : [],
    totalSessions: Math.max(0, toNumber(raw.totalSessions, 0)),
    totalUnits: Math.max(0, toNumber(raw.totalUnits, 0)),
    totalAmount: Math.max(0, toNumber(raw.totalAmount, 0)),
    unitRate: Math.max(0, toNumber(raw.unitRate, 0)),
    currency: "IDR",
    status: normalizeHonorRequestStatus(raw.status),
    note: toStringOrNull(raw.note),
    adminNote: toStringOrNull(raw.adminNote),
    requestedAt: toDateString(raw.requestedAt),
    approvedAt: toDateString(raw.approvedAt),
    rejectedAt: toDateString(raw.rejectedAt),
    paidAt: toDateString(raw.paidAt),
    createdAt: toDateString(raw.createdAt),
    updatedAt: toDateString(raw.updatedAt),
  };
}

export function buildTeacherHonorSummary(
  teacherId: string,
  teacherName: string,
  sessions: HonorSessionItem[],
  requests: HonorRequestRecord[],
  unitRate: number,
): TeacherHonorSummary {
  const eligibleSessions = sessions.filter(
    (item) => item.honorEligible && item.honorUnitCount > 0,
  );

  const availableSessions = eligibleSessions.filter(
    (item) => item.claimStatus === "available",
  );

  const requestedSessions = eligibleSessions.filter(
    (item) => item.claimStatus === "requested",
  );

  const approvedSessions = eligibleSessions.filter(
    (item) => item.claimStatus === "approved",
  );

  const paidSessions = eligibleSessions.filter(
    (item) => item.claimStatus === "paid",
  );

  const rejectedSessions = requests.filter(
    (item) => item.teacherId === teacherId && item.status === "rejected",
  ).length;

  const latestSessionAt =
    sessions
      .map((item) => item.scheduledDate || item.submittedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? null;

  const totalUnitsEligible = eligibleSessions.reduce(
    (sum, item) => sum + item.honorUnitCount,
    0,
  );
  const totalUnitsAvailable = availableSessions.reduce(
    (sum, item) => sum + item.honorUnitCount,
    0,
  );
  const totalUnitsRequested = requestedSessions.reduce(
    (sum, item) => sum + item.honorUnitCount,
    0,
  );
  const totalUnitsApproved = approvedSessions.reduce(
    (sum, item) => sum + item.honorUnitCount,
    0,
  );
  const totalUnitsPaid = paidSessions.reduce(
    (sum, item) => sum + item.honorUnitCount,
    0,
  );

  return {
    teacherId,
    teacherName,
    totalSessions: sessions.length,
    eligibleSessions: eligibleSessions.length,
    availableSessions: availableSessions.length,
    requestedSessions: requestedSessions.length,
    approvedSessions: approvedSessions.length,
    paidSessions: paidSessions.length,
    rejectedSessions,
    totalUnitsEligible,
    totalUnitsAvailable,
    totalUnitsRequested,
    totalUnitsApproved,
    totalUnitsPaid,
    totalAmountEligible: totalUnitsEligible * unitRate,
    totalAmountAvailable: totalUnitsAvailable * unitRate,
    totalAmountRequested: totalUnitsRequested * unitRate,
    totalAmountApproved: totalUnitsApproved * unitRate,
    totalAmountPaid: totalUnitsPaid * unitRate,
    latestSessionAt,
  };
}