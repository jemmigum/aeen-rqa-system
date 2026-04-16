import type {
  InvoiceDetailResponse,
  InvoiceListResponse,
  InvoiceListFilters,
  InvoiceRecheckResponse,
} from "@/types/invoice";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function buildQuery(
  filters: InvoiceListFilters & { tenantId?: string; invoiceId?: string },
) {
  const params = new URLSearchParams();

  params.set("tenantId", filters.tenantId ?? DEFAULT_TENANT_ID);

  if (filters.invoiceId) params.set("invoiceId", filters.invoiceId);
  if (filters.q) params.set("q", filters.q);
  if (filters.studentId) params.set("studentId", filters.studentId);
  if (filters.classId) params.set("classId", filters.classId);
  if (filters.status) params.set("status", filters.status);
  if (filters.urgency) params.set("urgency", filters.urgency);
  if (filters.paymentState) params.set("paymentState", filters.paymentState);
  if (filters.dueBucket) params.set("dueBucket", filters.dueBucket);
  if (typeof filters.limit === "number") params.set("limit", String(filters.limit));

  return params.toString();
}

export async function fetchInvoices(
  filters: InvoiceListFilters & { tenantId?: string } = {},
): Promise<InvoiceListResponse> {
  const query = buildQuery(filters);
  const response = await fetch(`/api/invoices?${query}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil daftar invoice");
  }

  return response.json();
}

export async function fetchInvoiceDetail(params: {
  invoiceId: string;
  tenantId?: string;
}): Promise<InvoiceDetailResponse> {
  const query = buildQuery({
    invoiceId: params.invoiceId,
    tenantId: params.tenantId ?? DEFAULT_TENANT_ID,
  });

  const response = await fetch(`/api/invoices?${query}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil detail invoice");
  }

  return response.json();
}

export async function recheckInvoicesApi(params?: {
  tenantId?: string;
  invoiceId?: string;
  limit?: number;
}): Promise<InvoiceRecheckResponse> {
  const response = await fetch(
    `/api/invoices/recheck?tenantId=${params?.tenantId ?? DEFAULT_TENANT_ID}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        invoiceId: params?.invoiceId,
        limit: params?.limit,
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Gagal menjalankan recheck invoice");
  }

  return response.json();
}

export async function createInvoicePaymentLink(params: {
  invoiceId: string;
  tenantId?: string;
  payerEmail?: string;
  payerName?: string;
  payerPhone?: string;
}): Promise<{
  ok: true;
  tenantId: string;
  invoiceId: string;
  xenditInvoiceId: string;
  xenditInvoiceUrl: string;
  xenditStatus: string;
  generatedAt: string;
}> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/invoices/${params.invoiceId}/payment-link?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId,
        payerEmail: params.payerEmail,
        payerName: params.payerName,
        payerPhone: params.payerPhone,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal membuat payment link");
  }

  return response.json();
}

export async function recheckSingleInvoiceApi(params: {
  invoiceId: string;
  tenantId?: string;
}): Promise<InvoiceRecheckResponse> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/invoices/${params.invoiceId}/recheck?tenantId=${tenantId}`,
    {
      method: "POST",
    },
  );

  if (!response.ok) {
    throw new Error("Gagal recheck invoice");
  }

  return response.json();
}

export const getInvoicesApi = fetchInvoices;
export const getInvoiceDetailApi = fetchInvoiceDetail;
export const postRecheckInvoicesApi = recheckInvoicesApi;