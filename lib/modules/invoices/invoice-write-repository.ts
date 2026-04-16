import "server-only";

import * as firebaseAdminModule from "@/lib/firebase/admin";
import { getInvoiceDetail, recheckInvoices } from "@/lib/modules/invoices/invoice-repository";
import {
  buildInvoiceCreatePayload,
  buildInvoiceNumber,
  buildInvoiceUpdatePatch,
} from "@/lib/modules/invoices/invoice-write-helpers";
import type {
  CancelInvoiceRequest,
  CreateInvoiceRequest,
  InvoiceMutationResponse,
  ManualPaymentRequest,
  UpdateInvoiceRequest,
} from "@/types/invoice-form";

type UnknownRecord = Record<string, unknown>;

type FirestoreLike = {
  collection: (path: string) => {
    get: () => Promise<{
      docs: Array<{
        id: string;
        data: () => UnknownRecord;
      }>;
    }>;
    doc: (id?: string) => {
      id: string;
      get: () => Promise<{
        exists: boolean;
        id: string;
        data: () => UnknownRecord;
      }>;
      set: (data: UnknownRecord, options?: { merge?: boolean }) => Promise<void>;
      update: (data: UnknownRecord) => Promise<void>;
    };
    where: (
      field: string,
      op: FirebaseFirestore.WhereFilterOp,
      value: unknown,
    ) => {
      get: () => Promise<{
        docs: Array<{
          id: string;
          data: () => UnknownRecord;
        }>;
      }>;
    };
  };
};

function getDb(): FirestoreLike {
  const maybeDb =
    (firebaseAdminModule as Record<string, unknown>).adminDb ??
    (firebaseAdminModule as Record<string, unknown>).db ??
    (firebaseAdminModule as Record<string, unknown>).firestore;

  if (
    !maybeDb ||
    typeof maybeDb !== "object" ||
    typeof (maybeDb as { collection?: unknown }).collection !== "function"
  ) {
    throw new Error(
      'Firestore admin instance tidak ditemukan di "@/lib/firebase/admin".',
    );
  }

  return maybeDb as FirestoreLike;
}

function invoicesPath(tenantId: string) {
  return `tenants/${tenantId}/invoices`;
}

function paymentsPath(tenantId: string) {
  return `tenants/${tenantId}/payments`;
}

async function getInvoiceCounter(tenantId: string) {
  const db = getDb();
  const snap = await db.collection(invoicesPath(tenantId)).get();
  return snap.docs.length + 1;
}

export async function createInvoice(
  tenantId: string,
  values: CreateInvoiceRequest,
): Promise<InvoiceMutationResponse> {
  const db = getDb();
  const issueDateIso = new Date(values.issueDate).toISOString();
  const counter = await getInvoiceCounter(tenantId);

  const collectionRef = db.collection(invoicesPath(tenantId));
  const docRef = collectionRef.doc();
  const invoiceNumber =
    values.invoiceNumber?.trim() || buildInvoiceNumber({ counter, issueDateIso });

  const payload = buildInvoiceCreatePayload({
    values,
    invoiceId: docRef.id,
    invoiceNumber,
  });

  await docRef.set({
    ...payload,
    tenantId,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await recheckInvoices(tenantId, { invoiceId: docRef.id });

  return {
    ok: true,
    tenantId,
    invoiceId: docRef.id,
    message: "Invoice berhasil dibuat",
    generatedAt: new Date().toISOString(),
  };
}

export async function updateInvoice(
  tenantId: string,
  values: UpdateInvoiceRequest,
): Promise<InvoiceMutationResponse> {
  const db = getDb();
  const docRef = db.collection(invoicesPath(tenantId)).doc(values.invoiceId);

  await docRef.update(buildInvoiceUpdatePatch(values));

  await recheckInvoices(tenantId, { invoiceId: values.invoiceId });

  return {
    ok: true,
    tenantId,
    invoiceId: values.invoiceId,
    message: "Invoice berhasil diperbarui",
    generatedAt: new Date().toISOString(),
  };
}

export async function recordManualPayment(
  tenantId: string,
  invoiceId: string,
  values: ManualPaymentRequest,
): Promise<InvoiceMutationResponse> {
  const db = getDb();
  const detail = await getInvoiceDetail(tenantId, invoiceId);

  if (!detail.invoice) {
    throw new Error("Invoice tidak ditemukan");
  }

  const invoice = detail.invoice;

  if (values.amount <= 0) {
    throw new Error("Nominal pembayaran harus lebih dari 0");
  }

  if (invoice.status === "cancelled") {
    throw new Error("Invoice yang dibatalkan tidak bisa dibayar");
  }

  if (invoice.outstandingAmount <= 0) {
    throw new Error("Invoice sudah lunas");
  }

  const paymentAmount = Math.min(values.amount, invoice.outstandingAmount);
  const paymentRef = db.collection(paymentsPath(tenantId)).doc();

  await paymentRef.set({
    tenantId,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    studentId: invoice.studentId,
    studentName: invoice.studentName,
    amount: paymentAmount,
    status: "paid",
    paymentMethod: values.paymentMethod,
    paidAt: values.paidAt ? new Date(values.paidAt) : new Date(),
    externalProvider: "manual",
    externalReferenceId: paymentRef.id,
    note: values.note || "Manual payment by admin",
    metadata: {
      source: "admin_manual_payment",
      requestedAmount: values.amount,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await recheckInvoices(tenantId, { invoiceId });

  return {
    ok: true,
    tenantId,
    invoiceId,
    message: "Pembayaran manual berhasil dicatat",
    generatedAt: new Date().toISOString(),
  };
}

export async function markInvoicePaidManual(
  tenantId: string,
  invoiceId: string,
  values: ManualPaymentRequest,
): Promise<InvoiceMutationResponse> {
  return recordManualPayment(tenantId, invoiceId, values);
}

export async function cancelInvoice(
  tenantId: string,
  invoiceId: string,
  values: CancelInvoiceRequest,
): Promise<InvoiceMutationResponse> {
  const db = getDb();
  const docRef = db.collection(invoicesPath(tenantId)).doc(invoiceId);

  await docRef.update({
    status: "cancelled",
    paymentLinkStatus: "expired",
    note: values.note || "Invoice dibatalkan oleh admin",
    updatedAt: new Date(),
  });

  return {
    ok: true,
    tenantId,
    invoiceId,
    message: "Invoice berhasil dibatalkan",
    generatedAt: new Date().toISOString(),
  };
}