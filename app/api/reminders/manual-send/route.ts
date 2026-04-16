import { NextResponse } from "next/server";
import type { ReminderChannel } from "@/types/reminder";
import { manualSendReminderById } from "@/lib/modules/reminders/reminder-manual-service";

type ManualSendBody = {
  id?: string;
  forceChannels?: ReminderChannel[];
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ManualSendBody;

    if (!body?.id) {
      return NextResponse.json(
        {
          ok: false,
          message: "ID reminder wajib diisi.",
        },
        { status: 400 }
      );
    }

    const item = await manualSendReminderById({
      id: body.id,
      forceChannels: Array.isArray(body.forceChannels) ? body.forceChannels : undefined,
    });

    return NextResponse.json({
      ok: true,
      message: "Reminder berhasil dikirim manual.",
      item,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengirim reminder manual.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}