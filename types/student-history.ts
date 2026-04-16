export type StudentBillingStatusKey =
  | "active"
  | "expiring"
  | "expired"
  | "belum";

export type StudentHistorySummary = {
  attendance: {
    totalLogs: number;
    attendedCount: number;
    noShowCount: number;
    presentNoSetoranCount: number;
    lastSessionDate: string;
    attendanceRate: number;
  };
  tahfizh: {
    totalLogs: number;
    lastSetoranDate: string;
    latestSurah: string;
    latestRange: string;
    averageQuality: string;
  };
  murajaah: {
    totalLogs: number;
    lastMurajaahDate: string;
    totalPagesTracked: number;
    totalMinutes: number;
    averageQuality: string;
  };
  billing: {
    totalInvoices: number;
    paidInvoices: number;
    unpaidInvoices: number;
    overdueInvoices: number;
    paymentCount: number;
    lastPaymentDate: string;
    lastDueDate: string;
    statusKey: StudentBillingStatusKey;
    statusLabel: "Aktif" | "Hampir Habis" | "Expired" | "Belum";
    statusHint: string;
  };
};

export type StudentDetailBundle = {
  student: any;
  operational: any;
  summary: StudentHistorySummary;
};