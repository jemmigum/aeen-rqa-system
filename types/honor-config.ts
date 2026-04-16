export interface HonorConfig {
  id: string;
  tenantId: string;
  unitRate: number;
  currency: "IDR";
  payoutNotes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface HonorPayoutRecord {
  id: string;
  tenantId: string;
  requestId: string;
  teacherId: string;
  teacherName: string;
  totalUnits: number;
  totalAmount: number;
  currency: "IDR";
  paidAt: string | null;
  note: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}