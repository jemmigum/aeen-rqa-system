import { NextResponse } from "next/server";
import {
  rebuildReminderQueue,
  processReminderQueue,
} from "@/lib/modules/reminders/reminder-repository";
import { buildReminderSummary } from "@/lib/modules/reminders/reminder-helpers";

export async function POST() {
  try {
    const rebuilt = await rebuildReminderQueue();
    const processed = await processReminderQueue();

    return NextResponse.json({
      ok: true,
      message: "Reminder queue berhasil dijalankan",
      mode: rebuilt.mode,
      rebuilt: {
        total: rebuilt.count,
      },
      processed: {
        totalQueuedBeforeRun: processed.totalQueuedBeforeRun,
        dueNowBeforeRun: processed.dueNowBeforeRun,
        sent: processed.sent,
        failed: processed.failed,
        cancelled: processed.cancelled,
        remainingQueued: processed.remainingQueued,
      },
      summary: buildReminderSummary(processed.items),
      items: processed.items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal menjalankan reminder queue",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}