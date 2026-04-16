import { NextResponse } from "next/server";
import { createGrowthReferral } from "@/lib/modules/growth/growth-repository";

type CreateReferralBody = {
  studentId?: string;
  parentName?: string;
  referredName?: string;
  referredPhone?: string;
  referredProgramInterest?: string;
  notes?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateReferralBody;

    if (!body.parentName || !body.referredName) {
      return NextResponse.json(
        {
          ok: false,
          message: "parentName dan referredName wajib diisi.",
        },
        { status: 400 }
      );
    }

    const referral = await createGrowthReferral({
      studentId: body.studentId,
      parentName: body.parentName,
      referredName: body.referredName,
      referredPhone: body.referredPhone,
      referredProgramInterest: body.referredProgramInterest,
      notes: body.notes,
    });

    return NextResponse.json({
      ok: true,
      message: "Referral berhasil dibuat.",
      referral,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal membuat referral.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}