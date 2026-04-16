export type InvoiceStatus =
  | "draft"
  | "issued"
  | "partially_paid"
  | "paid"
  | "overdue"
  | "cancelled";

export type InvoiceUrgency = "low" | "medium" | "high" | "critical";

export type InvoiceCollectionPriority = "normal" | "watch" | "follow_up" | "urgent";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "voided";

export type PaymentMethod =
  | "cash"
  | "bank_transfer"
  | "virtual_account"
  | "ewallet"
  | "qris"
  | "card"
  | "manual"
  | "other";

export type InvoiceSource = "system" | "imported" | "legacy" | "manual";

export interface InvoiceLineItem {
  id?: string;
  label: string;
  description?: string | null;
  qty: number;
  unitPrice: number;
  subtotal: number;
  metadata?: Record<string, unknown>;
}

export interface InvoiceOperationalSnapshot {
  paidAmount: number;
  outstandingAmount: number;
  paymentCount: number;
  lastPaymentAt: string | null;
  daysUntilDue: number | null;
  daysOverdue: number;
  urgency: InvoiceUrgency;
  collectionPriority: InvoiceCollectionPriority;
  derivedStatus: InvoiceStatus;
  unpaid: boolean;
  partiallyPaid: boolean;
  updatedAt: string;
}

export interface InvoiceRecord {
  id: string;
  tenantId: string;
  invoiceNumber: string;
  studentId: string | null;
  studentName: string | null;
  guardianName?: string | null;
  classId?: string | null;
  className?: string | null;

  source: InvoiceSource;
  status: InvoiceStatus;

  issueDate: string | null;
  dueDate: string | null;

  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  feeAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;

  lineItems: InvoiceLineItem[];

  note?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown>;

  xenditInvoiceId?: string | null;
  xenditInvoiceUrl?: string | null;
  paymentLinkStatus?: "not_ready" | "ready" | "expired" | "paid" | "failed" | null;

  operationalSnapshot: InvoiceOperationalSnapshot;

  createdAt: string | null;
  updatedAt: string | null;
}

export interface PaymentRecord {
  id: string;
  tenantId: string;
  invoiceId: string | null;
  invoiceNumber?: string | null;
  studentId?: string | null;
  studentName?: string | null;

  amount: number;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  paidAt: string | null;

  externalProvider?: "xendit" | "manual" | "other" | null;
  externalReferenceId?: string | null;

  note?: string | null;
  metadata?: Record<string, unknown>;

  createdAt: string | null;
  updatedAt: string | null;
}

export interface InvoiceListItem extends InvoiceRecord {}

export interface InvoiceListSummary {
  totalInvoices: number;
  totalAmount: number;
  totalPaidAmount: number;
  totalOutstandingAmount: number;
  overdueCount: number;
  unpaidCount: number;
  partiallyPaidCount: number;
  paidCount: number;
  criticalCount: number;
}

export interface InvoiceListFilters {
  q?: string;
  studentId?: string;
  classId?: string;
  status?: InvoiceStatus | "unpaid" | "all";
  urgency?: InvoiceUrgency | "all";
  paymentState?: "paid" | "partial" | "unpaid" | "overdue" | "all";
  dueBucket?: "upcoming" | "today" | "overdue" | "all";
  limit?: number;
}

export interface InvoiceListResponse {
  ok: true;
  tenantId: string;
  filters: InvoiceListFilters;
  summary: InvoiceListSummary;
  items: InvoiceListItem[];
  generatedAt: string;
}

export interface InvoiceDetailResponse {
  ok: true;
  tenantId: string;
  invoice: InvoiceRecord | null;
  payments: PaymentRecord[];
  generatedAt: string;
}

export interface InvoiceRecheckResultItem {
  invoiceId: string;
  invoiceNumber: string;
  previousStatus: InvoiceStatus;
  nextStatus: InvoiceStatus;
  previousOutstandingAmount: number;
  nextOutstandingAmount: number;
  changed: boolean;
}

export interface InvoiceRecheckResponse {
  ok: true;
  tenantId: string;
  processed: number;
  changed: number;
  items: InvoiceRecheckResultItem[];
  generatedAt: string;
}