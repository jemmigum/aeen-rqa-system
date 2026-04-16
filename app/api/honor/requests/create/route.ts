import { NextRequest, NextResponse } from "next/server";
import { createHonorRequest } from "@/lib/modules/honor/honor-repository";
import type { CreateHonorRequestPayload } from "@/types/honor";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateHonorRequestPayload;

    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      body.tenantId ||
      DEFAULT_TENANT_ID;

    if (!body.teacherId) {
      return NextResponse.json(
        {
          ok: false,
          message: "teacherId wajib diisi",
        },
        { status: 400 },
      );
    }

    const result = await createHonorRequest(tenantId, {
      ...body,
      tenantId,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/honor/requests/create error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membuat request honor",
      },
      { status: 500 },
    );
  }
}