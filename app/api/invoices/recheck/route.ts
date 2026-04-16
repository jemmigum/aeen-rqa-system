import { NextRequest, NextResponse } from "next/server";
import { recheckInvoices } from "@/lib/modules/invoices/invoice-repository";

const DEFAULT_TENANT_ID = "aeen-main";

function getTenantId(request: NextRequest) {
  return (
    request.nextUrl.searchParams.get("tenantId") ||
    request.headers.get("x-tenant-id") ||
    DEFAULT_TENANT_ID
  );
}

export async function POST(request: NextRequest) {
  try {
    const tenantId = getTenantId(request);
    const body = await request.json().catch(() => ({}));

    const result = await recheckInvoices(tenantId, {
      invoiceId: typeof body.invoiceId === "string" ? body.invoiceId : undefined,
      limit: typeof body.limit === "number" ? body.limit : undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/invoices/recheck error", error);

    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal recheck invoice",
      },
      { status: 500 },
    );
  }
}