import type {
  CreateXenditInvoiceBody,
  CreateXenditInvoiceResponse,
  PaymentDetailResponse,
  PaymentListFilters,
  PaymentListResponse,
} from "@/types/payment";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function buildQuery(params: Record<string, string | number | undefined | null>) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });

  return searchParams.toString();
}

export async function fetchPayments(
  filters: PaymentListFilters = {},
): Promise<PaymentListResponse> {
  const query = buildQuery({
    tenantId: filters.tenantId || DEFAULT_TENANT_ID,
    invoiceId: filters.invoiceId,
    studentId: filters.studentId,
    status: filters.status,
    provider: filters.provider,
    limit: filters.limit,
  });

  const response = await fetch(`/api/payments?${query}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil daftar pembayaran");
  }

  return response.json();
}

export async function fetchPaymentDetail(params: {
  paymentId: string;
  tenantId?: string;
}): Promise<PaymentDetailResponse> {
  const query = buildQuery({
    tenantId: params.tenantId || DEFAULT_TENANT_ID,
  });

  const response = await fetch(`/api/payments/${params.paymentId}?${query}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Gagal mengambil detail pembayaran");
  }

  return response.json();
}

export async function createXenditInvoiceLink(
  body: CreateXenditInvoiceBody,
): Promise<CreateXenditInvoiceResponse> {
  const response = await fetch(`/api/payments/xendit/create-invoice`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...body,
      tenantId: body.tenantId || DEFAULT_TENANT_ID,
    }),
  });

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal membuat payment link");
  }

  return response.json();
}