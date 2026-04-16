import { NextRequest, NextResponse } from "next/server";
import { getPaymentDetail } from "@/lib/modules/payments/payment-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function getTenantId(request: NextRequest) {
  return (
    request.nextUrl.searchParams.get("tenantId") ||
    request.headers.get("x-tenant-id") ||
    DEFAULT_TENANT_ID
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const tenantId = getTenantId(request);
    const { id } = await context.params;

    const result = await getPaymentDetail(tenantId, id);

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/payments/[id] error", error);

    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal mengambil detail pembayaran",
      },
      { status: 500 },
    );
  }
}