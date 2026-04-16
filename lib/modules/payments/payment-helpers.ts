import type {
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from "@/types/invoice";
import type { PaymentListItem } from "@/types/payment";

type UnknownRecord = Record<string, unknown>;

function isObject(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

export function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  return null;
}

export function toIsoDate(value: unknown): string | null {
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
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }

  if (isObject(value) && typeof value._seconds === "number") {
    const date = new Date(value._seconds * 1000);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }

  return null;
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

export function normalizePayment(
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
    paidAt: toIsoDate(raw.paidAt) ?? toIsoDate(raw.paymentDate),
    externalProvider:
      (toStringOrNull(raw.externalProvider) as PaymentRecord["externalProvider"]) ?? null,
    externalReferenceId: toStringOrNull(raw.externalReferenceId),
    note: toStringOrNull(raw.note),
    metadata: isObject(raw.metadata) ? raw.metadata : {},
    createdAt: toIsoDate(raw.createdAt),
    updatedAt: toIsoDate(raw.updatedAt),
  };
}

export function toPaymentListItem(payment: PaymentRecord): PaymentListItem {
  return {
    id: payment.id,
    tenantId: payment.tenantId,
    invoiceId: payment.invoiceId,
    invoiceNumber: payment.invoiceNumber,
    studentId: payment.studentId,
    studentName: payment.studentName,
    amount: payment.amount,
    status: payment.status,
    paymentMethod: payment.paymentMethod,
    paidAt: payment.paidAt,
    externalProvider: payment.externalProvider ?? null,
    externalReferenceId: payment.externalReferenceId ?? null,
    note: payment.note ?? null,
    metadata: payment.metadata ?? {},
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}