import { NextResponse, type NextRequest } from "next/server";
import { getReminderById } from "@/lib/modules/reminders/reminder-repository";

export async function GET(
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

    const item = await getReminderById(id);

    if (!item) {
      return NextResponse.json(
        {
          ok: false,
          message: "Reminder tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      item,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil detail reminder.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}