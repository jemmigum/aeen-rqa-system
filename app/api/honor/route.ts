import { NextRequest, NextResponse } from "next/server";
import { getHonorDashboard } from "@/lib/modules/honor/honor-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function GET(request: NextRequest) {
  try {
    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      DEFAULT_TENANT_ID;

    const result = await getHonorDashboard(tenantId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/honor error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat dashboard honor",
      },
      { status: 500 },
    );
  }
}