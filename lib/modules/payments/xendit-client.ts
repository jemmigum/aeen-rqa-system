import {
  buildXenditBasicAuthHeader,
  getXenditBaseUrl,
  getXenditSecretKey,
} from "@/lib/modules/payments/xendit-helpers";
import type {
  XenditCreateInvoiceRequest,
  XenditCreateInvoiceResponse,
} from "@/types/xendit";

export async function createXenditInvoice(
  payload: XenditCreateInvoiceRequest,
): Promise<XenditCreateInvoiceResponse> {
  const secretKey = getXenditSecretKey();
  const baseUrl = getXenditBaseUrl();

  const response = await fetch(`${baseUrl}/v2/invoices`, {
    method: "POST",
    headers: {
      Authorization: buildXenditBasicAuthHeader(secretKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Gagal membuat invoice Xendit: ${response.status} ${text}`);
  }

  return response.json();
}