import { NextRequest, NextResponse } from "next/server";
import { getTeacherHonorDetail } from "@/lib/modules/honor/honor-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ teacherId: string }> },
) {
  try {
    const { teacherId } = await context.params;

    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      DEFAULT_TENANT_ID;

    const result = await getTeacherHonorDetail(tenantId, teacherId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/honor/[teacherId] error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat detail honor guru",
      },
      { status: 500 },
    );
  }
}