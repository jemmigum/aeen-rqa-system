import { NextRequest, NextResponse } from "next/server";
import { getBillingOverview } from "@/lib/modules/invoices/invoice-dashboard-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function getTenantId(request: NextRequest) {
  return (
    request.nextUrl.searchParams.get("tenantId") ||
    request.headers.get("x-tenant-id") ||
    DEFAULT_TENANT_ID
  );
}

export async function GET(request: NextRequest) {
  try {
    const tenantId = getTenantId(request);
    const result = await getBillingOverview(tenantId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/admin/billing-overview error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil billing overview",
      },
      { status: 500 },
    );
  }
}