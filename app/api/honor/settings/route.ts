import { NextRequest, NextResponse } from "next/server";
import {
  getHonorConfig,
  listHonorPayouts,
  upsertHonorConfig,
} from "@/lib/modules/honor/honor-config-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function GET(request: NextRequest) {
  try {
    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      DEFAULT_TENANT_ID;

    const includePayouts =
      request.nextUrl.searchParams.get("includePayouts") === "1";

    const config = await getHonorConfig(tenantId);

    if (!includePayouts) {
      return NextResponse.json(config);
    }

    const payouts = await listHonorPayouts(tenantId);

    return NextResponse.json({
      ...config,
      payouts,
    });
  } catch (error) {
    console.error("GET /api/honor/settings error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal mengambil honor config",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));

    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      body.tenantId ||
      DEFAULT_TENANT_ID;

    const unitRate =
      typeof body.unitRate === "number"
        ? body.unitRate
        : Number(body.unitRate || 0);

    if (!Number.isFinite(unitRate) || unitRate < 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "unitRate tidak valid",
        },
        { status: 400 },
      );
    }

    const config = await upsertHonorConfig({
      tenantId,
      unitRate,
      payoutNotes:
        typeof body.payoutNotes === "string" ? body.payoutNotes : null,
    });

    return NextResponse.json(config);
  } catch (error) {
    console.error("POST /api/honor/settings error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal update honor config",
      },
      { status: 500 },
    );
  }
}