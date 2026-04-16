import crypto from "crypto";
import type { XenditCreateInvoiceRequest } from "@/types/xendit";

export function getXenditBaseUrl() {
  return process.env.XENDIT_BASE_URL || "https://api.xendit.co";
}

export function getXenditSecretKey() {
  const key = process.env.XENDIT_SECRET_KEY;
  if (!key) {
    throw new Error("XENDIT_SECRET_KEY belum di-set di environment.");
  }
  return key;
}

export function getXenditWebhookToken() {
  const token = process.env.XENDIT_WEBHOOK_TOKEN;
  if (!token) {
    throw new Error("XENDIT_WEBHOOK_TOKEN belum di-set di environment.");
  }
  return token;
}

export function buildXenditBasicAuthHeader(secretKey: string) {
  const token = Buffer.from(`${secretKey}:`).toString("base64");
  return `Basic ${token}`;
}

export function verifyXenditWebhookToken(tokenFromHeader: string | null) {
  if (!tokenFromHeader) return false;
  const expected = getXenditWebhookToken();

  try {
    return crypto.timingSafeEqual(
      Buffer.from(tokenFromHeader),
      Buffer.from(expected),
    );
  } catch {
    return false;
  }
}

export function buildExternalId(invoiceId: string) {
  return `invoice:${invoiceId}`;
}

export function buildXenditInvoicePayload(params: {
  invoiceId: string;
  amount: number;
  description: string;
  payerEmail?: string;
  payerName?: string;
  payerPhone?: string;
  successRedirectUrl?: string;
  failureRedirectUrl?: string;
  invoiceDurationSeconds?: number;
  metadata?: Record<string, unknown>;
}): XenditCreateInvoiceRequest {
  return {
    external_id: buildExternalId(params.invoiceId),
    amount: params.amount,
    payer_email: params.payerEmail,
    description: params.description,
    invoice_duration: params.invoiceDurationSeconds ?? 86400,
    success_redirect_url: params.successRedirectUrl,
    failure_redirect_url: params.failureRedirectUrl,
    currency: "IDR",
    reminder_time: 1,
    reminder_time_unit: "days",
    customer: {
      given_names: params.payerName,
      email: params.payerEmail,
      mobile_number: params.payerPhone,
    },
    customer_notification_preference: {
      invoice_created: ["email", "whatsapp"],
      invoice_reminder: ["email", "whatsapp"],
      invoice_paid: ["email"],
      invoice_expired: ["email"],
    },
    metadata: {
      ...(params.metadata ?? {}),
      source: "aeen-system",
      invoiceId: params.invoiceId,
    },
  };
}