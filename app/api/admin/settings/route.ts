import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getTenantSettingsBundle } from "@/lib/modules/settings/settings-repository";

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
    const data = await getTenantSettingsBundle(tenantId);

    return NextResponse.json({
      ok: true,
      tenantId,
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memuat tenant settings",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}