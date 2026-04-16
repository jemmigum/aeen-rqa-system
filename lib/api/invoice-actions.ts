import type {
  CancelInvoiceRequest,
  CreateInvoiceRequest,
  InvoiceMutationResponse,
  ManualPaymentRequest,
  UpdateInvoiceRequest,
} from "@/types/invoice-form";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function createInvoiceApi(
  body: CreateInvoiceRequest,
): Promise<InvoiceMutationResponse> {
  const response = await fetch("/api/invoices/create", {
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
    throw new Error(json?.message || "Gagal membuat invoice");
  }

  return response.json();
}

export async function updateInvoiceApi(
  invoiceId: string,
  body: Omit<UpdateInvoiceRequest, "invoiceId">,
): Promise<InvoiceMutationResponse> {
  const response = await fetch(`/api/invoices/${invoiceId}/update`, {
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
    throw new Error(json?.message || "Gagal update invoice");
  }

  return response.json();
}

export async function manualPaymentApi(
  invoiceId: string,
  body: ManualPaymentRequest,
): Promise<InvoiceMutationResponse> {
  const response = await fetch(`/api/invoices/${invoiceId}/manual-payment`, {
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
    throw new Error(json?.message || "Gagal mencatat pembayaran manual");
  }

  return response.json();
}

export async function cancelInvoiceApi(
  invoiceId: string,
  body?: CancelInvoiceRequest,
): Promise<InvoiceMutationResponse> {
  const response = await fetch(`/api/invoices/${invoiceId}/cancel`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...(body || {}),
      tenantId: body?.tenantId || DEFAULT_TENANT_ID,
    }),
  });

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal cancel invoice");
  }

  return response.json();
}