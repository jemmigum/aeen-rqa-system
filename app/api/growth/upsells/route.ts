import { NextResponse } from "next/server";
import { listGrowthUpsells } from "@/lib/modules/growth/growth-repository";

export async function GET() {
  try {
    const upsells = await listGrowthUpsells();

    return NextResponse.json({
      ok: true,
      upsells,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil upsell offers.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}