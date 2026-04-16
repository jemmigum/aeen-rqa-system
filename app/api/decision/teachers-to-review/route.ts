import { NextResponse } from "next/server";
import { getTeachersToReviewDecision } from "@/lib/modules/decision/decision-repository";

export async function GET() {
  try {
    const items = await getTeachersToReviewDecision();

    return NextResponse.json({
      ok: true,
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil daftar guru yang perlu direview.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}