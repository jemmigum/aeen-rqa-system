import { NextResponse } from "next/server";
import { getDecisionOverview } from "@/lib/modules/decision/decision-repository";

export async function GET() {
  try {
    const overview = await getDecisionOverview();

    return NextResponse.json({
      ok: true,
      overview,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil decision overview.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}