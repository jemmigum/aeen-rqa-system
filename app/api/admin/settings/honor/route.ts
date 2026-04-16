import { NextResponse } from "next/server";
import {
  getHonorSettings,
  saveHonorSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getHonorSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat honor settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      honorPerSession?: number;
      honorPerStudentUnit?: number;
      bonusPerPerfectAttendance?: number;
      penaltyPerMissingReport?: number;
      autoApproveEnabled?: boolean;
      payoutCycle?: "weekly" | "biweekly" | "monthly";
    };

    const data = await saveHonorSettings({
      honorPerSession: Number(body.honorPerSession ?? 50000),
      honorPerStudentUnit: Number(body.honorPerStudentUnit ?? 0),
      bonusPerPerfectAttendance: Number(body.bonusPerPerfectAttendance ?? 0),
      penaltyPerMissingReport: Number(body.penaltyPerMissingReport ?? 0),
      autoApproveEnabled: Boolean(body.autoApproveEnabled ?? false),
      payoutCycle: body.payoutCycle ?? "monthly",
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Honor settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan honor settings",
      },
      { status: 500 }
    );
  }
}