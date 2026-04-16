export interface InvoiceFormValues {
  tenantId?: string;
  invoiceNumber?: string;
  studentId?: string | null;
  studentName: string;
  guardianName?: string | null;
  classId?: string | null;
  className?: string | null;
  issueDate: string;
  dueDate: string;
  lineItemLabel: string;
  lineItemDescription?: string | null;
  amount: number;
  note?: string | null;
  status?: "draft" | "issued";
}

export interface CreateInvoiceRequest extends InvoiceFormValues {}

export interface UpdateInvoiceRequest extends InvoiceFormValues {
  invoiceId: string;
}

export interface ManualPaymentRequest {
  tenantId?: string;
  amount: number;
  paymentMethod:
    | "cash"
    | "bank_transfer"
    | "virtual_account"
    | "ewallet"
    | "qris"
    | "card"
    | "manual"
    | "other";
  note?: string | null;
  paidAt?: string | null;
}

export interface CancelInvoiceRequest {
  tenantId?: string;
  note?: string | null;
}

export interface InvoiceMutationResponse {
  ok: true;
  tenantId: string;
  invoiceId: string;
  message: string;
  generatedAt: string;
}