import * as firebaseAdminModule from "@/lib/firebase/admin";
import {
  normalizePayment,
  toPaymentListItem,
} from "@/lib/modules/payments/payment-helpers";
import {
  getInvoiceDetail,
  recheckInvoices,
} from "@/lib/modules/invoices/invoice-repository";
import type {
  CreateXenditInvoiceResponse,
  PaymentDetailResponse,
  PaymentListFilters,
  PaymentListResponse,
  XenditWebhookProcessResponse,
} from "@/types/payment";
import type {
  XenditCreateInvoiceResponse,
  XenditInvoiceWebhookPayload,
} from "@/types/xendit";

type UnknownRecord = Record<string, unknown>;

type FirestoreLike = {
  collection: (path: string) => {
    get: () => Promise<{
      docs: Array<{
        id: string;
        data: () => UnknownRecord;
        ref: { update: (data: UnknownRecord) => Promise<void> };
      }>;
    }>;
    doc: (id: string) => {
      get: () => Promise<{
        exists: boolean;
        id: string;
        data: () => UnknownRecord;
        ref: {
          set: (data: UnknownRecord, options?: { merge?: boolean }) => Promise<void>;
        };
      }>;
      set: (data: UnknownRecord, options?: { merge?: boolean }) => Promise<void>;
      update: (data: UnknownRecord) => Promise<void>;
    };
    orderBy: (field: string, direction?: "asc" | "desc") => {
      limit: (n: number) => {
        get: () => Promise<{
          docs: Array<{
            id: string;
            data: () => UnknownRecord;
          }>;
        }>;
      };
    };
    limit: (n: number) => {
      get: () => Promise<{
        docs: Array<{
          id: string;
          data: () => UnknownRecord;
        }>;
      }>;
    };
  };
};

type PaymentSortLike = {
  accessEndAt?: unknown;
  periodEnd?: unknown;
  paidAt?: unknown;
  paymentDate?: unknown;
  createdAt?: unknown;
  metadata?: unknown;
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
    throw new Error('Firestore admin instance tidak ditemukan di "@/lib/firebase/admin".');
  }

  return maybeDb as FirestoreLike;
}

function invoicesPath(tenantId: string) {
  return `tenants/${tenantId}/invoices`;
}

function paymentsPath(tenantId: string) {
  return `tenants/${tenantId}/payments`;
}

function notificationsPath(tenantId: string) {
  return `tenants/${tenantId}/notifications`;
}

function toTime(value: unknown) {
  if (!value) return 0;

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
  }

  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function getPaymentBusinessSortTime(item: PaymentSortLike) {
  const metadata =
    typeof item.metadata === "object" && item.metadata
      ? (item.metadata as Record<string, unknown>)
      : {};

  return Math.max(
    toTime(item.accessEndAt),
    toTime(item.periodEnd),
    toTime(metadata.accessEndAt),
    toTime(metadata.periodEnd),
    toTime(item.paidAt),
    toTime(item.paymentDate),
    toTime(item.createdAt)
  );
}

export async function listPayments(
  tenantId: string,
  filters: PaymentListFilters = {}
): Promise<PaymentListResponse> {
  const db = getDb();
  const snap = await db.collection(paymentsPath(tenantId)).get();

  let items = snap.docs
    .map((doc) => normalizePayment(tenantId, doc.id, doc.data()))
    .map(toPaymentListItem);

  if (filters.invoiceId) {
    items = items.filter((item) => item.invoiceId === filters.invoiceId);
  }

  if (filters.studentId) {
    items = items.filter((item) => item.studentId === filters.studentId);
  }

  if (filters.status) {
    items = items.filter((item) => item.status === filters.status);
  }

  if (filters.provider && filters.provider !== "all") {
    items = items.filter((item) => item.externalProvider === filters.provider);
  }

  items = items
    .sort((a, b) => {
      const timeA = getPaymentBusinessSortTime(a);
      const timeB = getPaymentBusinessSortTime(b);
      return timeB - timeA;
    })
    .slice(0, Math.max(1, Math.min(filters.limit ?? 100, 500)));

  return {
    ok: true,
    tenantId,
    items,
    generatedAt: new Date().toISOString(),
  };
}

export async function getPaymentDetail(
  tenantId: string,
  paymentId: string
): Promise<PaymentDetailResponse> {
  const db = getDb();
  const doc = await db.collection(paymentsPath(tenantId)).doc(paymentId).get();

  if (!doc.exists) {
    return {
      ok: true,
      tenantId,
      payment: null,
      generatedAt: new Date().toISOString(),
    };
  }

  const payment = toPaymentListItem(
    normalizePayment(tenantId, doc.id, doc.data())
  );

  return {
    ok: true,
    tenantId,
    payment,
    generatedAt: new Date().toISOString(),
  };
}

export async function attachXenditInvoiceToInvoice(params: {
  tenantId: string;
  invoiceId: string;
  xendit: XenditCreateInvoiceResponse;
}): Promise<CreateXenditInvoiceResponse> {
  const db = getDb();
  const invoiceRef = db.collection(invoicesPath(params.tenantId)).doc(params.invoiceId);

  await invoiceRef.update({
    xenditInvoiceId: params.xendit.id,
    xenditInvoiceUrl: params.xendit.invoice_url,
    paymentLinkStatus:
      params.xendit.status === "PAID" || params.xendit.status === "SETTLED"
        ? "paid"
        : "ready",
    xenditSnapshot: {
      status: params.xendit.status,
      amount: params.xendit.amount,
      expiryDate: params.xendit.expiry_date ?? null,
      invoiceUrl: params.xendit.invoice_url,
      updatedAt: new Date(),
    },
    updatedAt: new Date(),
  });

  return {
    ok: true,
    tenantId: params.tenantId,
    invoiceId: params.invoiceId,
    xenditInvoiceId: params.xendit.id,
    xenditInvoiceUrl: params.xendit.invoice_url,
    xenditStatus: params.xendit.status,
    generatedAt: new Date().toISOString(),
  };
}

export async function processXenditWebhook(params: {
  tenantId: string;
  payload: XenditInvoiceWebhookPayload;
}): Promise<XenditWebhookProcessResponse> {
  const db = getDb();
  const payload = params.payload;

  const externalId = payload.external_id?.trim();
  if (!externalId) {
    return {
      ok: true,
      tenantId: params.tenantId,
      accepted: false,
      reason: "external_id tidak ada",
      generatedAt: new Date().toISOString(),
    };
  }

  const invoiceId = externalId.startsWith("invoice:")
    ? externalId.replace("invoice:", "")
    : externalId;

  const invoiceDetail = await getInvoiceDetail(params.tenantId, invoiceId);

  if (!invoiceDetail.invoice) {
    return {
      ok: true,
      tenantId: params.tenantId,
      accepted: false,
      reason: "invoice tidak ditemukan",
      invoiceId,
      generatedAt: new Date().toISOString(),
    };
  }

  const invoice = invoiceDetail.invoice;

  const paymentRefId =
    payload.payment_id ||
    payload.payment_method_id ||
    payload.id ||
    `xendit-${invoiceId}`;

  const paymentRef = db.collection(paymentsPath(params.tenantId)).doc(paymentRefId);

  const paidStatus = payload.status === "PAID" || payload.status === "SETTLED";

  const paymentAmount =
    typeof payload.paid_amount === "number"
      ? payload.paid_amount
      : typeof payload.amount === "number"
      ? payload.amount
      : invoice.outstandingAmount;

  await paymentRef.set(
    {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      amount: paymentAmount,
      status: paidStatus ? "paid" : payload.status.toLowerCase(),
      paymentMethod: payload.payment_method || payload.payment_channel || "xendit",
      paidAt: payload.paid_at ? new Date(payload.paid_at) : new Date(),
      externalProvider: "xendit",
      externalReferenceId: payload.id,
      note: "Xendit webhook payment",
      metadata: {
        webhookStatus: payload.status,
        paymentChannel: payload.payment_channel ?? null,
        paymentDestination: payload.payment_destination ?? null,
        payerEmail: payload.payer_email ?? null,
        invoiceUrl: payload.invoice_url ?? null,
        raw: payload,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    { merge: true }
  );

  await db.collection(invoicesPath(params.tenantId)).doc(invoice.id).update({
    xenditInvoiceId: payload.id ?? invoice.xenditInvoiceId ?? null,
    xenditInvoiceUrl: payload.invoice_url ?? invoice.xenditInvoiceUrl ?? null,
    paymentLinkStatus: paidStatus
      ? "paid"
      : payload.status === "EXPIRED"
      ? "expired"
      : payload.status === "FAILED" || payload.status === "VOIDED"
      ? "failed"
      : "ready",
    xenditSnapshot: {
      status: payload.status,
      amount: payload.amount ?? null,
      paidAmount: payload.paid_amount ?? null,
      paidAt: payload.paid_at ?? null,
      paymentMethod: payload.payment_method ?? null,
      paymentChannel: payload.payment_channel ?? null,
      updatedAt: new Date(),
    },
    updatedAt: new Date(),
  });

  if (paidStatus && invoice.studentId) {
    await db
      .collection(notificationsPath(params.tenantId))
      .doc(`payment-${paymentRefId}`)
      .set(
        {
          type: "payment_success",
          audienceRole: "student",
          studentId: invoice.studentId,
          title: "Pembayaran berhasil",
          body: `Pembayaran untuk invoice ${invoice.invoiceNumber} sudah diterima.`,
          status: "unread",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        { merge: true }
      );
  }

  await recheckInvoices(params.tenantId, { invoiceId: invoice.id });

  return {
    ok: true,
    tenantId: params.tenantId,
    accepted: true,
    invoiceId: invoice.id,
    paymentId: paymentRefId,
    generatedAt: new Date().toISOString(),
  };
}