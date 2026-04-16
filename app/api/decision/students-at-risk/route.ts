import { NextResponse } from "next/server";
import { getStudentsAtRiskDecision } from "@/lib/modules/decision/decision-repository";

export async function GET() {
  try {
    const items = await getStudentsAtRiskDecision();

    return NextResponse.json({
      ok: true,
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil daftar siswa at risk.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}