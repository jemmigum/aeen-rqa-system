import type {
  InvoiceCollectionPriority,
  InvoiceLineItem,
  InvoiceOperationalSnapshot,
  InvoiceRecord,
  InvoiceStatus,
  InvoiceUrgency,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from "@/types/invoice";

type UnknownRecord = Record<string, unknown>;

function isObject(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number(value.replace(/,/g, "").trim());
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

function toDateString(value: unknown): string | null {
  if (!value) return null;

  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    isObject(value) &&
    typeof (value as { toDate?: () => Date }).toDate === "function"
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
  }

  if (isObject(value) && typeof value._seconds === "number") {
    const millis = value._seconds * 1000;
    const date = new Date(millis);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }

  return null;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isInvoiceStatus(value: string): value is InvoiceStatus {
  return [
    "draft",
    "issued",
    "partially_paid",
    "paid",
    "overdue",
    "cancelled",
  ].includes(value);
}

function isPaymentStatus(value: string): value is PaymentStatus {
  return ["pending", "paid", "failed", "refunded", "voided"].includes(value);
}

function isPaymentMethod(value: string): value is PaymentMethod {
  return [
    "cash",
    "bank_transfer",
    "virtual_account",
    "ewallet",
    "qris",
    "card",
    "manual",
    "other",
  ].includes(value);
}

export function diffInDays(fromIso: string | null, to = new Date()): number | null {
  if (!fromIso) return null;
  const from = new Date(fromIso);
  if (Number.isNaN(from.getTime())) return null;

  const a = startOfDay(from).getTime();
  const b = startOfDay(to).getTime();
  return Math.round((a - b) / (1000 * 60 * 60 * 24));
}

export function computeInvoiceDerivedStatus(params: {
  baseStatus?: string | null;
  totalAmount: number;
  paidAmount: number;
  dueDate: string | null;
}): InvoiceStatus {
  const baseStatus = params.baseStatus?.toLowerCase().trim() ?? "";
  const outstanding = Math.max(0, params.totalAmount - params.paidAmount);
  const dueDelta = diffInDays(params.dueDate);

  if (baseStatus === "cancelled" || baseStatus === "void" || baseStatus === "canceled") {
    return "cancelled";
  }

  if (outstanding <= 0 && params.totalAmount > 0) {
    return "paid";
  }

  if (params.paidAmount > 0 && outstanding > 0) {
    if (typeof dueDelta === "number" && dueDelta < 0) return "overdue";
    return "partially_paid";
  }

  if (typeof dueDelta === "number" && dueDelta < 0) {
    return "overdue";
  }

  if (baseStatus === "draft") {
    return "draft";
  }

  return "issued";
}

export function computeInvoiceUrgency(params: {
  derivedStatus: InvoiceStatus;
  daysUntilDue: number | null;
  outstandingAmount: number;
}): InvoiceUrgency {
  if (params.outstandingAmount <= 0) return "low";

  if (params.derivedStatus === "overdue") {
    if ((params.daysUntilDue ?? 0) <= -14) return "critical";
    return "high";
  }

  if (params.daysUntilDue === null) return "medium";
  if (params.daysUntilDue <= 0) return "high";
  if (params.daysUntilDue <= 3) return "high";
  if (params.daysUntilDue <= 7) return "medium";

  return "low";
}

export function computeCollectionPriority(params: {
  derivedStatus: InvoiceStatus;
  urgency: InvoiceUrgency;
  outstandingAmount: number;
  paidAmount: number;
}): InvoiceCollectionPriority {
  if (params.outstandingAmount <= 0) return "normal";
  if (params.derivedStatus === "overdue" && params.urgency === "critical") return "urgent";
  if (params.derivedStatus === "overdue") return "follow_up";
  if (params.paidAmount > 0 && params.outstandingAmount > 0) return "watch";
  if (params.urgency === "high") return "follow_up";
  return "normal";
}

export function buildOperationalSnapshot(params: {
  totalAmount: number;
  dueDate: string | null;
  payments: PaymentRecord[];
  baseStatus?: string | null;
}): InvoiceOperationalSnapshot {
  const successfulPayments = params.payments.filter((payment) => payment.status === "paid");
  const paidAmount = successfulPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const outstandingAmount = Math.max(0, params.totalAmount - paidAmount);

  const lastPaymentAt =
    successfulPayments
      .map((payment) => payment.paidAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? null;

  const daysUntilDue = diffInDays(params.dueDate);
  const daysOverdue =
    typeof daysUntilDue === "number" && daysUntilDue < 0 ? Math.abs(daysUntilDue) : 0;

  const derivedStatus = computeInvoiceDerivedStatus({
    baseStatus: params.baseStatus,
    totalAmount: params.totalAmount,
    paidAmount,
    dueDate: params.dueDate,
  });

  const urgency = computeInvoiceUrgency({
    derivedStatus,
    daysUntilDue,
    outstandingAmount,
  });

  const collectionPriority = computeCollectionPriority({
    derivedStatus,
    urgency,
    outstandingAmount,
    paidAmount,
  });

  return {
    paidAmount,
    outstandingAmount,
    paymentCount: successfulPayments.length,
    lastPaymentAt,
    daysUntilDue,
    daysOverdue,
    urgency,
    collectionPriority,
    derivedStatus,
    unpaid: outstandingAmount > 0 && paidAmount <= 0,
    partiallyPaid: paidAmount > 0 && outstandingAmount > 0,
    updatedAt: new Date().toISOString(),
  };
}

export function normalizePaymentRecord(
  tenantId: string,
  id: string,
  raw: UnknownRecord,
): PaymentRecord {
  const rawStatus = (toStringOrNull(raw.status) ?? "pending").toLowerCase();
  const rawMethod = (toStringOrNull(raw.paymentMethod) ?? "manual").toLowerCase();

  return {
    id,
    tenantId,
    invoiceId: toStringOrNull(raw.invoiceId),
    invoiceNumber: toStringOrNull(raw.invoiceNumber),
    studentId: toStringOrNull(raw.studentId),
    studentName: toStringOrNull(raw.studentName),
    amount: toNumber(raw.amount),
    status: isPaymentStatus(rawStatus) ? rawStatus : "pending",
    paymentMethod: isPaymentMethod(rawMethod) ? rawMethod : "manual",
    paidAt: toDateString(raw.paidAt) ?? toDateString(raw.paymentDate),
    externalProvider:
      (toStringOrNull(raw.externalProvider) as PaymentRecord["externalProvider"]) ?? null,
    externalReferenceId: toStringOrNull(raw.externalReferenceId),
    note: toStringOrNull(raw.note),
    metadata: isObject(raw.metadata) ? raw.metadata : {},
    createdAt: toDateString(raw.createdAt),
    updatedAt: toDateString(raw.updatedAt),
  };
}

function normalizeLineItems(rawLineItems: unknown): InvoiceLineItem[] {
  if (!Array.isArray(rawLineItems)) return [];

  return rawLineItems.reduce<InvoiceLineItem[]>((acc, entry, index) => {
    if (!isObject(entry)) return acc;

    const qty = Math.max(1, toNumber(entry.qty, 1));
    const unitPrice = toNumber(entry.unitPrice);
    const subtotal = toNumber(entry.subtotal, qty * unitPrice);

    acc.push({
      id: toStringOrNull(entry.id) ?? `line-${index + 1}`,
      label: toStringOrNull(entry.label) ?? toStringOrNull(entry.name) ?? `Item ${index + 1}`,
      description: toStringOrNull(entry.description),
      qty,
      unitPrice,
      subtotal,
      metadata: isObject(entry.metadata) ? entry.metadata : {},
    });

    return acc;
  }, []);
}

export function normalizeInvoiceRecord(
  tenantId: string,
  id: string,
  raw: UnknownRecord,
  payments: PaymentRecord[],
): InvoiceRecord {
  const lineItems = normalizeLineItems(raw.lineItems);

  const lineItemsSubtotal = lineItems.reduce((sum, item) => sum + item.subtotal, 0);

  const subtotalAmount =
    toNumber(raw.subtotalAmount) ||
    toNumber(raw.subtotal) ||
    lineItemsSubtotal;

  const discountAmount = toNumber(raw.discountAmount);
  const feeAmount = toNumber(raw.feeAmount);
  const taxAmount = toNumber(raw.taxAmount);

  const explicitTotal =
    toNumber(raw.totalAmount) ||
    toNumber(raw.amount) ||
    toNumber(raw.grandTotal);

  const totalAmount =
    explicitTotal > 0
      ? explicitTotal
      : Math.max(0, subtotalAmount - discountAmount + feeAmount + taxAmount);

  const dueDate = toDateString(raw.dueDate);
  const snapshot = buildOperationalSnapshot({
    totalAmount,
    dueDate,
    payments,
    baseStatus: toStringOrNull(raw.status),
  });

  const rawStatus = (toStringOrNull(raw.status) ?? snapshot.derivedStatus).toLowerCase();
  const status: InvoiceStatus = isInvoiceStatus(rawStatus)
    ? rawStatus
    : snapshot.derivedStatus;

  return {
    id,
    tenantId,
    invoiceNumber:
      toStringOrNull(raw.invoiceNumber) ??
      toStringOrNull(raw.number) ??
      `INV-${id.slice(0, 8).toUpperCase()}`,
    studentId: toStringOrNull(raw.studentId),
    studentName: toStringOrNull(raw.studentName),
    guardianName: toStringOrNull(raw.guardianName),
    classId: toStringOrNull(raw.classId),
    className: toStringOrNull(raw.className),
    source: ((toStringOrNull(raw.source) ?? "legacy") as InvoiceRecord["source"]),
    status,
    issueDate: toDateString(raw.issueDate) ?? toDateString(raw.createdAt),
    dueDate,
    currency: toStringOrNull(raw.currency) ?? "IDR",
    subtotalAmount,
    discountAmount,
    feeAmount,
    taxAmount,
    totalAmount,
    paidAmount: snapshot.paidAmount,
    outstandingAmount: snapshot.outstandingAmount,
    lineItems,
    note: toStringOrNull(raw.note),
    tags: Array.isArray(raw.tags)
      ? raw.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    metadata: isObject(raw.metadata) ? raw.metadata : {},
    xenditInvoiceId: toStringOrNull(raw.xenditInvoiceId),
    xenditInvoiceUrl: toStringOrNull(raw.xenditInvoiceUrl),
    paymentLinkStatus:
      (toStringOrNull(raw.paymentLinkStatus) as InvoiceRecord["paymentLinkStatus"]) ?? "not_ready",
    operationalSnapshot: snapshot,
    createdAt: toDateString(raw.createdAt),
    updatedAt: toDateString(raw.updatedAt),
  };
}

export function filterInvoiceByQuery(invoice: InvoiceRecord, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;

  const haystack = [
    invoice.invoiceNumber,
    invoice.studentName,
    invoice.guardianName,
    invoice.className,
    invoice.note,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(needle);
}

export function sortInvoicesForOps(a: InvoiceRecord, b: InvoiceRecord): number {
  const urgencyWeight: Record<InvoiceUrgency, number> = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
  };

  const overdueDelta =
    (b.operationalSnapshot.daysOverdue ?? 0) - (a.operationalSnapshot.daysOverdue ?? 0);
  if (overdueDelta !== 0) return overdueDelta;

  const urgencyDelta =
    urgencyWeight[b.operationalSnapshot.urgency] - urgencyWeight[a.operationalSnapshot.urgency];
  if (urgencyDelta !== 0) return urgencyDelta;

  return b.outstandingAmount - a.outstandingAmount;
}