import { NextResponse } from "next/server";
import { buildAndStoreReminderQueue } from "@/lib/modules/reminder-admin/reminder-engine";

export async function POST() {
  try {
    const tenantId = "aeen-main";

    const queue = await buildAndStoreReminderQueue(tenantId);

    return NextResponse.json({
      ok: true,
      total: queue.length,
      items: queue,
      message: `Reminder queue berhasil dibentuk. Total queue: ${queue.length}.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membentuk reminder queue.",
      },
      { status: 500 }
    );
  }
}