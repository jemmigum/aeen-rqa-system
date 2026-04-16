import { NextResponse } from "next/server";
import { getGrowthOverview } from "@/lib/modules/growth/growth-repository";

export async function GET() {
  try {
    const overview = await getGrowthOverview();

    return NextResponse.json({
      ok: true,
      overview,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil growth overview.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}