export type ClassStatus = "Sehat" | "Warning" | "Regroup";

export type ClassRecord = {
  id: string;
  name: string;
  program: string;
  teacher: string;
  schedule: string;
  active: number;
  atRisk: number;
  unpaid: number;
  minCapacity: number;
  idealCapacity: number;
  maxCapacity: number;
  zoom: string;
  status: ClassStatus;
};

export type ClassHealthLevel = "Sehat" | "Pantau" | "Warning" | "Regroup";

export type ClassActionPriority =
  | "Pantau"
  | "Follow-up Siswa"
  | "Stabilisasi Kelas"
  | "Regroup Sekarang";

export type ClassOperationalSnapshot = {
  record: ClassRecord;
  occupancyRate: number;
  unpaidRate: number;
  atRiskRate: number;
  seatGapToIdeal: number;
  seatGapToMinimum: number;
  healthScore: number;
  healthLevel: ClassHealthLevel;
  actionPriority: ClassActionPriority;
  primaryReason: string;
  financialPressure: "Rendah" | "Sedang" | "Tinggi";
};