import { NextResponse, type NextRequest } from "next/server";
import { getMurajaahHeatmapByStudent } from "@/lib/modules/murajaah/murajaah-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const data = await getMurajaahHeatmapByStudent(id);

    return NextResponse.json({
      ok: true,
      source: isAdminConfigured() ? "firestore" : "mock",
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil heatmap murajaah siswa",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}