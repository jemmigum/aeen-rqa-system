import { NextRequest, NextResponse } from "next/server";
import { recheckInvoices } from "@/lib/modules/invoices/invoice-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      DEFAULT_TENANT_ID;

    const result = await recheckInvoices(tenantId, {
      invoiceId: id,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/invoices/[id]/recheck error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal recheck invoice",
      },
      { status: 500 },
    );
  }
}