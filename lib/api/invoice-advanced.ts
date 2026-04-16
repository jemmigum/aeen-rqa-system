import type {
  GenerateInvoiceCycleInput,
  GenerateInvoiceCycleResponse,
} from "@/types/billing-cycle";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function cancelInvoiceApi(params: {
  invoiceId: string;
  tenantId?: string;
  note?: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/invoices/${params.invoiceId}/cancel?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId,
        note: params.note,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal cancel invoice");
  }

  return response.json();
}

export async function partialPaymentInvoiceApi(params: {
  invoiceId: string;
  tenantId?: string;
  amount: number;
  paymentMethod?:
    | "cash"
    | "bank_transfer"
    | "virtual_account"
    | "ewallet"
    | "qris"
    | "card"
    | "manual"
    | "other";
  note?: string;
  paidAt?: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/invoices/${params.invoiceId}/partial-payment?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tenantId,
        amount: params.amount,
        paymentMethod: params.paymentMethod || "manual",
        note: params.note,
        paidAt: params.paidAt,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal partial payment invoice");
  }

  return response.json();
}

export async function generateInvoiceCycleApi(
  input: GenerateInvoiceCycleInput,
): Promise<GenerateInvoiceCycleResponse> {
  const tenantId = input.tenantId ?? DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/invoices/generate-cycle?tenantId=${tenantId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...input,
        tenantId,
      }),
    },
  );

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    throw new Error(json?.message || "Gagal generate invoice cycle");
  }

  return response.json();
}