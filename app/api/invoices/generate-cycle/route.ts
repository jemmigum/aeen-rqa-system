import { NextRequest, NextResponse } from "next/server";
import { generateInvoicesByCycle } from "@/lib/modules/invoices/invoice-batch-repository";
import type { GenerateInvoiceCycleInput } from "@/types/billing-cycle";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as GenerateInvoiceCycleInput;

    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      body.tenantId ||
      DEFAULT_TENANT_ID;

    const result = await generateInvoicesByCycle(tenantId, {
      ...body,
      tenantId,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/invoices/generate-cycle error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal generate invoice cycle",
      },
      { status: 500 },
    );
  }
}