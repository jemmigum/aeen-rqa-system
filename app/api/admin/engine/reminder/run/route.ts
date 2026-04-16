import { NextResponse } from "next/server";
import { runReminderEngine } from "@/lib/modules/engine/reminder-engine";

export async function POST() {
  try {
    const result = await runReminderEngine();

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch {
    return NextResponse.json({
      ok: false,
    });
  }
}