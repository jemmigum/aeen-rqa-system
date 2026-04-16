export interface GenerateInvoiceCycleInput {
  tenantId?: string;
  cycleLabel?: string | null;
  dueDate?: string | null;
  issueDate?: string | null;
  amount?: number;
  classIds?: string[];
  studentIds?: string[];
  note?: string | null;
  saveMode?: "draft" | "issued";
}

export interface GenerateInvoiceCycleItemResult {
  invoiceId: string;
  invoiceNumber: string;
  studentId: string | null;
  studentName: string | null;
  classId: string | null;
  className: string | null;
}

export interface GenerateInvoiceCycleResponse {
  ok: true;
  tenantId: string;
  count: number;
  items: GenerateInvoiceCycleItemResult[];
  generatedAt: string;
}