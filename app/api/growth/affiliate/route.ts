import { NextResponse } from "next/server";
import { listGrowthAffiliateLeads } from "@/lib/modules/growth/growth-repository";

export async function GET() {
  try {
    const affiliates = await listGrowthAffiliateLeads();

    return NextResponse.json({
      ok: true,
      affiliates,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil affiliate leads.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}