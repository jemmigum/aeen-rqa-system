export type GatewayProvider = "xendit" | "manual" | "other";

export type PaymentGatewayLinkStatus =
  | "not_ready"
  | "ready"
  | "expired"
  | "paid"
  | "failed";

export interface PaymentListFilters {
  tenantId?: string;
  invoiceId?: string;
  studentId?: string;
  status?: string;
  provider?: GatewayProvider | "all";
  limit?: number;
}

export interface PaymentListItem {
  id: string;
  tenantId: string;
  invoiceId: string | null;
  invoiceNumber?: string | null;
  studentId?: string | null;
  studentName?: string | null;
  amount: number;
  status: string;
  paymentMethod: string;
  paidAt: string | null;
  externalProvider?: GatewayProvider | null;
  externalReferenceId?: string | null;
  note?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface PaymentListResponse {
  ok: true;
  tenantId: string;
  items: PaymentListItem[];
  generatedAt: string;
}

export interface PaymentDetailResponse {
  ok: true;
  tenantId: string;
  payment: PaymentListItem | null;
  generatedAt: string;
}

export interface CreateXenditInvoiceBody {
  tenantId?: string;
  invoiceId: string;
  payerEmail?: string;
  payerName?: string;
  payerPhone?: string;
  successRedirectUrl?: string;
  failureRedirectUrl?: string;
  invoiceDurationSeconds?: number;
}

export interface CreateXenditInvoiceResponse {
  ok: true;
  tenantId: string;
  invoiceId: string;
  xenditInvoiceId: string;
  xenditInvoiceUrl: string;
  xenditStatus: string;
  generatedAt: string;
}

export interface XenditWebhookProcessResponse {
  ok: true;
  tenantId: string;
  accepted: boolean;
  reason?: string;
  invoiceId?: string;
  paymentId?: string;
  generatedAt: string;
}