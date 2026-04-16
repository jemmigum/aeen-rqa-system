import { NextResponse } from "next/server";
import {
  getReminderSettings,
  saveReminderSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getReminderSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat reminder settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      unpaidReminderEnabled?: boolean;
      unpaidReminderHoursBefore?: number;
      missingReportReminderEnabled?: boolean;
      missingReportHoursAfter?: number;
      atRiskFollowupEnabled?: boolean;
      retryLimit?: number;
      adminCcEnabled?: boolean;
    };

    const data = await saveReminderSettings({
      unpaidReminderEnabled: Boolean(body.unpaidReminderEnabled ?? true),
      unpaidReminderHoursBefore: Number(body.unpaidReminderHoursBefore ?? 24),
      missingReportReminderEnabled: Boolean(
        body.missingReportReminderEnabled ?? true
      ),
      missingReportHoursAfter: Number(body.missingReportHoursAfter ?? 6),
      atRiskFollowupEnabled: Boolean(body.atRiskFollowupEnabled ?? true),
      retryLimit: Number(body.retryLimit ?? 3),
      adminCcEnabled: Boolean(body.adminCcEnabled ?? true),
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Reminder settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan reminder settings",
      },
      { status: 500 }
    );
  }
}