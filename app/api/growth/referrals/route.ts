import { NextResponse } from "next/server";
import { listGrowthReferrals } from "@/lib/modules/growth/growth-repository";

export async function GET() {
  try {
    const referrals = await listGrowthReferrals();

    return NextResponse.json({
      ok: true,
      referrals,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil referral leads.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}