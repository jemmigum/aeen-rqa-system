import { NextResponse, type NextRequest } from "next/server";
import { cancelReminderById } from "@/lib/modules/reminders/reminder-repository";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Reminder ID wajib diisi.",
        },
        { status: 400 }
      );
    }

    const item = await cancelReminderById(id);

    return NextResponse.json({
      ok: true,
      message: "Reminder berhasil dibatalkan",
      item,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal membatalkan reminder",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}