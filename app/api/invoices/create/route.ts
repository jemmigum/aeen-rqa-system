import { NextRequest, NextResponse } from "next/server";
import { createInvoice } from "@/lib/modules/invoices/invoice-write-repository";
import type { CreateInvoiceRequest } from "@/types/invoice-form";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateInvoiceRequest;
    const tenantId = body.tenantId || DEFAULT_TENANT_ID;

    const result = await createInvoice(tenantId, body);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/invoices/create error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal membuat invoice",
      },
      { status: 500 },
    );
  }
}