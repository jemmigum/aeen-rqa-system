import { NextRequest, NextResponse } from "next/server";
import { processXenditWebhook } from "@/lib/modules/payments/payment-repository";
import { verifyXenditWebhookToken } from "@/lib/modules/payments/xendit-helpers";
import type { XenditInvoiceWebhookPayload } from "@/types/xendit";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(request: NextRequest) {
  try {
    const callbackToken =
      request.headers.get("x-callback-token") ||
      request.headers.get("X-CALLBACK-TOKEN");

    if (!verifyXenditWebhookToken(callbackToken)) {
      return NextResponse.json(
        { ok: false, message: "Webhook token tidak valid" },
        { status: 401 },
      );
    }

    const payload = (await request.json()) as XenditInvoiceWebhookPayload;

    const metadataTenantId =
      typeof payload.metadata?.tenantId === "string"
        ? payload.metadata.tenantId
        : null;

    const tenantId = metadataTenantId || DEFAULT_TENANT_ID;

    const result = await processXenditWebhook({
      tenantId,
      payload,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/payments/xendit/webhook error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memproses webhook Xendit",
      },
      { status: 500 },
    );
  }
}