import { NextResponse } from "next/server";
import { runPendingReminderQueue } from "@/lib/modules/reminder-admin/reminder-dispatcher";

export async function POST() {
  try {
    const tenantId = "aeen-main";

    const result = await runPendingReminderQueue(tenantId);

    return NextResponse.json({
      ok: true,
      processed: result.processed,
      skippedByRetryLimit: result.skippedByRetryLimit,
      sent: result.sent,
      failed: result.failed,
      remainingQueued: result.remainingQueued,
      message: `Reminder queue dijalankan. Diproses: ${result.processed}.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menjalankan reminder queue.",
      },
      { status: 500 }
    );
  }
}