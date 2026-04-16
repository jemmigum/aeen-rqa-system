import { NextResponse } from "next/server";
import {
  listReminders,
  rebuildReminderQueue,
} from "@/lib/modules/reminders/reminder-repository";
import { buildReminderSummary } from "@/lib/modules/reminders/reminder-helpers";

export async function GET() {
  try {
    const items = await listReminders();

    if (items.length > 0) {
      return NextResponse.json({
        ok: true,
        total: items.length,
        source: "stored-reminder-queue",
        items,
        summary: buildReminderSummary(items),
      });
    }

    const rebuilt = await rebuildReminderQueue();

    return NextResponse.json({
      ok: true,
      total: rebuilt.count,
      source: rebuilt.mode === "firestore" ? "rebuild-firestore" : "rebuild-mock",
      items: rebuilt.items,
      summary: buildReminderSummary(rebuilt.items),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil reminder queue",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}