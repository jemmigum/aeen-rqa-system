import { NextResponse } from "next/server";
import { syncStudentRewardsFromPayments } from "@/lib/modules/rewards/reward-repository";

type SyncRewardBody = {
  studentId?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SyncRewardBody;
    const studentId = body.studentId || "";

    if (!studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "studentId wajib diisi.",
        },
        { status: 400 }
      );
    }

    const result = await syncStudentRewardsFromPayments(studentId);

    return NextResponse.json({
      ok: true,
      message: "Bonus berhasil disinkronkan dari pembayaran.",
      overview: result.overview,
      unlockedNow: result.unlockedNow,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal sync bonus dari pembayaran.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}