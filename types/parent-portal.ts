export type ParentPortalHeatmapCell = {
  page: number;
  totalMinutes: number;
  strengthLabel: "Lemah" | "Cukup" | "Kuat" | "Sangat Kuat";
};

export type ParentPortalMurajaahSummary = {
  totalSessions: number;
  totalMinutes: number;
  strongestPages: ParentPortalHeatmapCell[];
  weakestPages: ParentPortalHeatmapCell[];
  heatmap: ParentPortalHeatmapCell[];
};

export type ParentPortalTahfizhSummary = {
  totalEntries: number;
  latestSurah: string;
  latestAyahRange: string;
  totalSetorCount: number;
};

export type ParentPortalTilawahSummary = {
  totalSessions: number;
  totalMinutes: number;
  averageMinutesPerSession: number;
};

export type ParentPortalReminderItem = {
  id: string;
  title: string;
  message: string;
  status: string;
  priority?: string;
  scheduledAt?: string;
  reasonLabel?: string;
  actionLabel?: string;
};

export type ParentPortalNotificationItem = {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt?: string;
};

export type ParentPortalPaymentItem = {
  id: string;
  invoiceId?: string;
  invoiceNumber?: string;
  amount: number;
  method?: string;
  status?: string;
  paidAt?: string;
  createdAt?: string;
};

export type ParentPortalInvoiceItem = {
  id: string;
  invoiceNumber: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate?: string;
  xenditPaymentUrl?: string;
};

export type ParentPortalOverview = {
  studentId: string;
  studentName: string;
  className: string;
  riskLevel: string;
  activeReminderCount: number;
  unreadNotificationCount: number;
  overdueInvoiceCount: number;
  totalOutstandingAmount: number;
  murajaah: ParentPortalMurajaahSummary;
  tahfizh: ParentPortalTahfizhSummary;
  tilawah: ParentPortalTilawahSummary;
  reminders: ParentPortalReminderItem[];
  notifications: ParentPortalNotificationItem[];
  invoices: ParentPortalInvoiceItem[];
  payments: ParentPortalPaymentItem[];
};

export type ParentPortalProgressResponse = {
  ok: boolean;
  studentId: string;
  studentName: string;
  murajaah: ParentPortalMurajaahSummary;
  tahfizh: ParentPortalTahfizhSummary;
  tilawah: ParentPortalTilawahSummary;
};

export type ParentPortalOverviewResponse = {
  ok: boolean;
  overview: ParentPortalOverview;
};

export type ParentPortalPaymentHistoryResponse = {
  ok: boolean;
  studentId: string;
  studentName: string;
  invoices: ParentPortalInvoiceItem[];
  payments: ParentPortalPaymentItem[];
  summary: {
    overdueInvoiceCount: number;
    totalOutstandingAmount: number;
    totalPaidAmount: number;
  };
};