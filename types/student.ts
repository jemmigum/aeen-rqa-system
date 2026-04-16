export type StudentStatus =
  | "Aktif"
  | "Belum Hadir Pertama"
  | "Warning"
  | "Hold"
  | "Unknown";

export type InvoiceStatus = "Paid" | "Upcoming" | "Overdue" | "Unknown";

export type StudentRiskLevel = "Rendah" | "Sedang" | "Tinggi" | "Kritis";

export type StudentActionPriority =
  | "Pantau"
  | "Follow-up"
  | "Hubungi Hari Ini"
  | "Tindakan Sekarang";

export type StudentRecord = {
  id: string;
  legacyId?: string;

  fullName: string;
  parentName: string;
  phone: string;
  email: string;

  city?: string;
  preferredDay?: string;
  preferredTime?: string;

  program: string;
  className: string;
  teacher: string;

  registrationDate: string;
  paymentDate: string;
  scheduleSelectedDate: string;
  startDate: string;

  initialPaymentStatus?: string;
  durationType?: string;
  gender?: string;

  status: StudentStatus;
  riskNote: string;

  attendanceSummary: {
    totalPackage: number;
    attended: number;
    noShow: number;
    remaining: number;
  };

  tahfizh: {
    latest: string;
    quality: string;
    nextTarget: string;
    note: string;
  };

  murajaah: {
    pages: string;
    quality: string;
    note: string;
  };

  billing: {
    currentStatus: InvoiceStatus;
    nextDueDate: string;
    monthlyFee: string;
  };

  source?: {
    importBatch?: string;
    sourceName?: string;
    rowNumber?: number;
  };

  createdAt?: string;
  updatedAt?: string;
};

export type StudentOperationalStatus =
  | "Aman"
  | "Pantau"
  | "Perlu Tindakan"
  | "Kritis"
  | "Unknown";

export type MurajaahStrengthLevel =
  | "Belum Lancar"
  | "Lancar"
  | "Hampir Mutqin"
  | "Mutqin"
  | "Belum Ada Data";

export type StudentBillingState = "active" | "tempo" | "belum";
export type StudentBillingLabel = "Aktif" | "Tempo" | "Belum";

export type StudentOperationalSnapshot = {
  record: StudentRecord;
  riskScore: number;
  riskLevel: StudentRiskLevel;
  actionPriority: StudentActionPriority;
  operationalStatus: StudentOperationalStatus;
  primaryReason: string;

  billingPressure: "Rendah" | "Sedang" | "Tinggi";
  attendancePressure: "Rendah" | "Sedang" | "Tinggi";
  learningPressure: "Rendah" | "Sedang" | "Tinggi";

  attendanceRate: number;
  attendanceLogCount: number;
  attendedCount: number;
  noShowCount: number;
  presentNoSetoranCount: number;

  unpaidInvoiceCount: number;
  overdueInvoiceCount: number;
  paymentCount: number;

  billingStatusState: StudentBillingState;
  billingStatusLabel: StudentBillingLabel;
  billingStatusHint: string;

  murajaahLogCount: number;
  murajaahTotalMinutes: number;
  murajaahStrength: MurajaahStrengthLevel;

  latestAttendanceDate: string;
  latestMurajaahDate: string;
  latestPaymentDate: string;
};