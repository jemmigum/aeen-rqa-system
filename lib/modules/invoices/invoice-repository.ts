import * as firebaseAdminModule from "@/lib/firebase/admin";
import {
  filterInvoiceByQuery,
  normalizeInvoiceRecord,
  normalizePaymentRecord,
  sortInvoicesForOps,
} from "@/lib/modules/invoices/invoice-helpers";
import type {
  InvoiceDetailResponse,
  InvoiceListFilters,
  InvoiceListResponse,
  InvoiceRecord,
  InvoiceRecheckResponse,
  InvoiceRecheckResultItem,
  PaymentRecord,
} from "@/types/invoice";

type FirestoreLike = {
  collection: (path: string) => {
    get: () => Promise<{
      docs: Array<{
        id: string;
        data: () => Record<string, unknown>;
        ref: { update: (data: Record<string, unknown>) => Promise<void> };
      }>;
    }>;
    doc: (id: string) => {
      get: () => Promise<{
        exists: boolean;
        id: string;
        data: () => Record<string, unknown>;
      }>;
      update: (data: Record<string, unknown>) => Promise<void>;
    };
    where: (field: string, op: FirebaseFirestore.WhereFilterOp, value: unknown) => {
      get: () => Promise<{
        docs: Array<{
          id: string;
          data: () => Record<string, unknown>;
        }>;
      }>;
    };
    limit: (n: number) => {
      get: () => Promise<{
        docs: Array<{
          id: string;
          data: () => Record<string, unknown>;
        }>;
      }>;
    };
  };
  batch: () => {
    update: (ref: unknown, data: Record<string, unknown>) => void;
    commit: () => Promise<void>;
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
      'Firestore admin instance tidak ditemukan di "@/lib/firebase/admin". Pastikan export db/adminDb/firestore tersedia.',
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

async function loadAllInvoicesRaw(tenantId: string) {
  const db = getDb();
  return db.collection(invoicesPath(tenantId)).get();
}

async function loadPaymentsByInvoiceIds(
  tenantId: string,
  invoiceIds: string[],
): Promise<Record<string, PaymentRecord[]>> {
  const db = getDb();
  const grouped: Record<string, PaymentRecord[]> = {};

  if (invoiceIds.length === 0) return grouped;

  const uniqueIds = Array.from(new Set(invoiceIds.filter(Boolean)));

  for (let i = 0; i < uniqueIds.length; i += 10) {
    const chunk = uniqueIds.slice(i, i + 10);
    const snap = await db
      .collection(paymentsPath(tenantId))
      .where("invoiceId", "in", chunk)
      .get();

    for (const doc of snap.docs) {
      const payment = normalizePaymentRecord(tenantId, doc.id, doc.data());
      if (!payment.invoiceId) continue;
      if (!grouped[payment.invoiceId]) grouped[payment.invoiceId] = [];
      grouped[payment.invoiceId].push(payment);
    }
  }

  return grouped;
}

async function loadPaymentsForSingleInvoice(
  tenantId: string,
  invoiceId: string,
): Promise<PaymentRecord[]> {
  const db = getDb();
  const snap = await db
    .collection(paymentsPath(tenantId))
    .where("invoiceId", "==", invoiceId)
    .get();

  return snap.docs.map((doc) => normalizePaymentRecord(tenantId, doc.id, doc.data()));
}

function applyFilters(items: InvoiceRecord[], filters: InvoiceListFilters): InvoiceRecord[] {
  return items.filter((item) => {
    if (filters.q && !filterInvoiceByQuery(item, filters.q)) return false;
    if (filters.studentId && item.studentId !== filters.studentId) return false;
    if (filters.classId && item.classId !== filters.classId) return false;

    if (filters.status && filters.status !== "all") {
      if (filters.status === "unpaid") {
        if (!item.operationalSnapshot.unpaid) return false;
      } else if (item.status !== filters.status) {
        return false;
      }
    }

    if (filters.urgency && filters.urgency !== "all") {
      if (item.operationalSnapshot.urgency !== filters.urgency) return false;
    }

    if (filters.paymentState && filters.paymentState !== "all") {
      if (filters.paymentState === "paid" && item.outstandingAmount > 0) return false;
      if (
        filters.paymentState === "partial" &&
        !(item.paidAmount > 0 && item.outstandingAmount > 0)
      ) {
        return false;
      }
      if (filters.paymentState === "unpaid" && !item.operationalSnapshot.unpaid) return false;
      if (filters.paymentState === "overdue" && item.status !== "overdue") return false;
    }

    if (filters.dueBucket && filters.dueBucket !== "all") {
      const daysUntilDue = item.operationalSnapshot.daysUntilDue;
      if (filters.dueBucket === "overdue" && !(typeof daysUntilDue === "number" && daysUntilDue < 0)) {
        return false;
      }
      if (filters.dueBucket === "today" && daysUntilDue !== 0) return false;
      if (
        filters.dueBucket === "upcoming" &&
        !(typeof daysUntilDue === "number" && daysUntilDue >= 1 && daysUntilDue <= 7)
      ) {
        return false;
      }
    }

    return true;
  });
}

export async function listInvoices(
  tenantId: string,
  filters: InvoiceListFilters = {},
): Promise<InvoiceListResponse> {
  const invoiceSnap = await loadAllInvoicesRaw(tenantId);
  const invoiceIds = invoiceSnap.docs.map((doc) => doc.id);
  const paymentsMap = await loadPaymentsByInvoiceIds(tenantId, invoiceIds);

  const items = invoiceSnap.docs
    .map((doc) =>
      normalizeInvoiceRecord(tenantId, doc.id, doc.data(), paymentsMap[doc.id] ?? []),
    )
    .filter((item) => item.status !== "cancelled")
    .sort(sortInvoicesForOps);

  const filtered = applyFilters(items, filters);
  const limited = filtered.slice(0, Math.max(1, Math.min(filters.limit ?? 100, 500)));

  const summary = {
    totalInvoices: filtered.length,
    totalAmount: filtered.reduce((sum, item) => sum + item.totalAmount, 0),
    totalPaidAmount: filtered.reduce((sum, item) => sum + item.paidAmount, 0),
    totalOutstandingAmount: filtered.reduce((sum, item) => sum + item.outstandingAmount, 0),
    overdueCount: filtered.filter((item) => item.status === "overdue").length,
    unpaidCount: filtered.filter((item) => item.operationalSnapshot.unpaid).length,
    partiallyPaidCount: filtered.filter(
      (item) => item.paidAmount > 0 && item.outstandingAmount > 0,
    ).length,
    paidCount: filtered.filter((item) => item.outstandingAmount <= 0).length,
    criticalCount: filtered.filter(
      (item) => item.operationalSnapshot.urgency === "critical",
    ).length,
  };

  return {
    ok: true,
    tenantId,
    filters,
    summary,
    items: limited,
    generatedAt: new Date().toISOString(),
  };
}

export async function getInvoiceDetail(
  tenantId: string,
  invoiceId: string,
): Promise<InvoiceDetailResponse> {
  const db = getDb();
  const doc = await db.collection(invoicesPath(tenantId)).doc(invoiceId).get();

  if (!doc.exists) {
    return {
      ok: true,
      tenantId,
      invoice: null,
      payments: [],
      generatedAt: new Date().toISOString(),
    };
  }

  const payments = await loadPaymentsForSingleInvoice(tenantId, invoiceId);
  const invoice = normalizeInvoiceRecord(tenantId, doc.id, doc.data(), payments);

  return {
    ok: true,
    tenantId,
    invoice,
    payments,
    generatedAt: new Date().toISOString(),
  };
}

export async function recheckInvoices(
  tenantId: string,
  options?: { invoiceId?: string; limit?: number },
): Promise<InvoiceRecheckResponse> {
  const db = getDb();

  const invoiceSnap = await loadAllInvoicesRaw(tenantId);

  let invoiceDocs = invoiceSnap.docs;
  if (options?.invoiceId) {
    invoiceDocs = invoiceDocs.filter((doc) => doc.id === options.invoiceId);
  }
  if (options?.limit) {
    invoiceDocs = invoiceDocs.slice(0, options.limit);
  }

  const invoiceIds = invoiceDocs.map((doc) => doc.id);
  const paymentsMap = await loadPaymentsByInvoiceIds(tenantId, invoiceIds);

  const batch = db.batch();
  const results: InvoiceRecheckResultItem[] = [];

  for (const doc of invoiceDocs) {
    const raw = doc.data();
    const previousStatus = (String(raw.status ?? "issued") as InvoiceRecord["status"]);
    const previousOutstandingAmount = Number(raw.outstandingAmount ?? raw.remainingAmount ?? 0);

    const normalized = normalizeInvoiceRecord(
      tenantId,
      doc.id,
      raw,
      paymentsMap[doc.id] ?? [],
    );

    const nextStatus = normalized.status;
    const nextOutstandingAmount = normalized.outstandingAmount;

    const changed =
      previousStatus !== nextStatus ||
      Math.round(previousOutstandingAmount) !== Math.round(nextOutstandingAmount);

    batch.update(doc.ref, {
      status: normalized.status,
      paidAmount: normalized.paidAmount,
      outstandingAmount: normalized.outstandingAmount,
      operationalSnapshot: normalized.operationalSnapshot,
      updatedAt: new Date(),
    });

    results.push({
      invoiceId: doc.id,
      invoiceNumber: normalized.invoiceNumber,
      previousStatus,
      nextStatus,
      previousOutstandingAmount,
      nextOutstandingAmount,
      changed,
    });
  }

  if (invoiceDocs.length > 0) {
    await batch.commit();
  }

  return {
    ok: true,
    tenantId,
    processed: results.length,
    changed: results.filter((item) => item.changed).length,
    items: results,
    generatedAt: new Date().toISOString(),
  };
}