export type HonorRequestStatus =
  | "draft"
  | "requested"
  | "approved"
  | "rejected"
  | "paid";

export type HonorSessionClaimStatus =
  | "available"
  | "requested"
  | "approved"
  | "paid";

export interface HonorSessionItem {
  id: string;
  tenantId: string;
  teacherId: string;
  teacherName: string;
  classId: string | null;
  className: string | null;
  scheduledDate: string | null;
  submittedAt: string | null;
  reportDisciplineStatus: string | null;
  honorEligible: boolean;
  honorUnitCount: number;
  claimStatus: HonorSessionClaimStatus;
  honorRequestId: string | null;
}

export interface TeacherHonorSummary {
  teacherId: string;
  teacherName: string;
  totalSessions: number;
  eligibleSessions: number;
  availableSessions: number;
  requestedSessions: number;
  approvedSessions: number;
  paidSessions: number;
  rejectedSessions: number;
  totalUnitsEligible: number;
  totalUnitsAvailable: number;
  totalUnitsRequested: number;
  totalUnitsApproved: number;
  totalUnitsPaid: number;
  totalAmountEligible: number;
  totalAmountAvailable: number;
  totalAmountRequested: number;
  totalAmountApproved: number;
  totalAmountPaid: number;
  latestSessionAt: string | null;
}

export interface HonorRequestRecord {
  id: string;
  tenantId: string;
  teacherId: string;
  teacherName: string;
  sessionIds: string[];
  totalSessions: number;
  totalUnits: number;
  totalAmount: number;
  unitRate: number;
  currency: "IDR";
  status: HonorRequestStatus;
  note: string | null;
  adminNote: string | null;
  requestedAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  paidAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface HonorDashboardResponse {
  ok: true;
  tenantId: string;
  source: "firestore" | "mock";
  unitRate: number;
  currency: "IDR";
  teachers: TeacherHonorSummary[];
  requests: HonorRequestRecord[];
  generatedAt: string;
}

export interface TeacherHonorDetailResponse {
  ok: true;
  tenantId: string;
  source: "firestore" | "mock";
  unitRate: number;
  currency: "IDR";
  summary: TeacherHonorSummary | null;
  sessions: HonorSessionItem[];
  requests: HonorRequestRecord[];
  generatedAt: string;
}

export interface CreateHonorRequestPayload {
  tenantId?: string;
  teacherId: string;
  teacherName?: string;
  note?: string | null;
}

export interface HonorRequestMutationResponse {
  ok: true;
  tenantId: string;
  requestId: string;
  message: string;
  generatedAt: string;
}