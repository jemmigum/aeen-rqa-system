import { NextRequest, NextResponse } from "next/server";
import { approveHonorRequest } from "@/lib/modules/honor/honor-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      body.tenantId ||
      DEFAULT_TENANT_ID;

    const result = await approveHonorRequest(
      tenantId,
      id,
      typeof body.adminNote === "string" ? body.adminNote : undefined,
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/honor/requests/[id]/approve error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal approve honor request",
      },
      { status: 500 },
    );
  }
}