import type { InvoiceFormValues } from "@/types/invoice-form";
import type { InvoiceLineItem, InvoiceRecord } from "@/types/invoice";

function pad(num: number, size = 3) {
  return String(num).padStart(size, "0");
}

export function normalizeDateInputToIso(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Tanggal tidak valid: ${value}`);
  }
  return date.toISOString();
}

export function buildInvoiceLineItems(values: InvoiceFormValues): InvoiceLineItem[] {
  const amount = Number(values.amount || 0);

  return [
    {
      id: "line-1",
      label: values.lineItemLabel,
      description: values.lineItemDescription || null,
      qty: 1,
      unitPrice: amount,
      subtotal: amount,
      metadata: {},
    },
  ];
}

export function buildInvoiceNumber(params: {
  counter: number;
  issueDateIso: string;
}) {
  const date = new Date(params.issueDateIso);
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1, 2);
  return `INV-${year}${month}-${pad(params.counter, 4)}`;
}

export function buildInvoiceCreatePayload(params: {
  values: InvoiceFormValues;
  invoiceId: string;
  invoiceNumber: string;
}): Partial<InvoiceRecord> {
  const issueDateIso = normalizeDateInputToIso(params.values.issueDate);
  const dueDateIso = normalizeDateInputToIso(params.values.dueDate);
  const amount = Number(params.values.amount || 0);
  const lineItems = buildInvoiceLineItems(params.values);

  return {
    id: params.invoiceId,
    invoiceNumber: params.invoiceNumber,
    studentId: params.values.studentId || null,
    studentName: params.values.studentName,
    guardianName: params.values.guardianName || null,
    classId: params.values.classId || null,
    className: params.values.className || null,
    source: "manual",
    status: params.values.status || "issued",
    issueDate: issueDateIso,
    dueDate: dueDateIso,
    currency: "IDR",
    subtotalAmount: amount,
    discountAmount: 0,
    feeAmount: 0,
    taxAmount: 0,
    totalAmount: amount,
    paidAmount: 0,
    outstandingAmount: amount,
    lineItems,
    note: params.values.note || null,
    tags: ["manual"],
    metadata: {},
    xenditInvoiceId: null,
    xenditInvoiceUrl: null,
    paymentLinkStatus: "not_ready",
    operationalSnapshot: {
      paidAmount: 0,
      outstandingAmount: amount,
      paymentCount: 0,
      lastPaymentAt: null,
      daysUntilDue: null,
      daysOverdue: 0,
      urgency: "medium",
      collectionPriority: "normal",
      derivedStatus: params.values.status || "issued",
      unpaid: amount > 0,
      partiallyPaid: false,
      updatedAt: new Date().toISOString(),
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function buildInvoiceUpdatePatch(values: InvoiceFormValues) {
  const issueDateIso = normalizeDateInputToIso(values.issueDate);
  const dueDateIso = normalizeDateInputToIso(values.dueDate);
  const amount = Number(values.amount || 0);
  const lineItems = buildInvoiceLineItems(values);

  return {
    studentId: values.studentId || null,
    studentName: values.studentName,
    guardianName: values.guardianName || null,
    classId: values.classId || null,
    className: values.className || null,
    status: values.status || "issued",
    issueDate: issueDateIso,
    dueDate: dueDateIso,
    subtotalAmount: amount,
    discountAmount: 0,
    feeAmount: 0,
    taxAmount: 0,
    totalAmount: amount,
    lineItems,
    note: values.note || null,
    updatedAt: new Date(),
  };
}