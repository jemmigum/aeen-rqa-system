import { NextResponse } from "next/server";
import { listRewardDefinitions } from "@/lib/modules/rewards/reward-repository";

export async function GET() {
  try {
    const rewards = await listRewardDefinitions();

    return NextResponse.json({
      ok: true,
      rewards,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil master rewards.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}