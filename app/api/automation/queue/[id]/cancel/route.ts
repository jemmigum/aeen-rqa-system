import { NextResponse, type NextRequest } from "next/server";
import { cancelReminderById } from "@/lib/modules/reminders/reminder-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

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
          message: "ID queue tidak ditemukan.",
        },
        { status: 400 }
      );
    }

    await cancelReminderById(id, DEFAULT_TENANT_ID);

    return NextResponse.json({
      ok: true,
      message: "Queue berhasil dibatalkan.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membatalkan queue.",
      },
      { status: 500 }
    );
  }
}