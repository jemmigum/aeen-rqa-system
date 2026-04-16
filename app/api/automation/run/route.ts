import { NextResponse } from "next/server";
import { runAutomationEngine } from "@/lib/modules/automation/automation-runner";

type RunAutomationBody = {
  dryRun?: boolean;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as RunAutomationBody;
    const result = await runAutomationEngine({
      dryRun: Boolean(body.dryRun),
    });

    return NextResponse.json({
      ok: true,
      message: body.dryRun
        ? "Automation engine dry run berhasil dijalankan."
        : "Automation engine berhasil dijalankan.",
      queued: result.queued,
      processed: result.processed,
      success: result.success,
      failed: result.failed,
      skipped: result.skipped,
      queue: result.queue,
      logs: result.logs,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal menjalankan automation engine.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}