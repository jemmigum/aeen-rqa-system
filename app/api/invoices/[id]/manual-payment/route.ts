import { NextRequest, NextResponse } from "next/server";
import { recordManualPayment } from "@/lib/modules/invoices/invoice-write-repository";
import type { ManualPaymentRequest } from "@/types/invoice-form";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as ManualPaymentRequest;
    const tenantId = body.tenantId || DEFAULT_TENANT_ID;

    const result = await recordManualPayment(tenantId, id, body);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/invoices/[id]/manual-payment error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mencatat pembayaran manual",
      },
      { status: 500 },
    );
  }
}