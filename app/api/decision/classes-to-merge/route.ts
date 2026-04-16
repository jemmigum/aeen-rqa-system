import { NextResponse } from "next/server";
import { getClassesToMergeDecision } from "@/lib/modules/decision/decision-repository";

export async function GET() {
  try {
    const tenantId = "aeen-main";
    const items = await getClassesToMergeDecision(tenantId);

    return NextResponse.json({
      ok: true,
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil daftar kelas yang perlu di-merge.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}