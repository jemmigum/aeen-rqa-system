import { NextResponse } from "next/server";
import { getAutomationOverview } from "@/lib/modules/automation/automation-repository";

export async function GET() {
  try {
    const overview = await getAutomationOverview();

    return NextResponse.json({
      ok: true,
      overview,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil automation overview.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}