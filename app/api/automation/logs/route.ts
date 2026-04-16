import { NextResponse } from "next/server";
import {
  listAutomationLogs,
  listAutomationQueue,
} from "@/lib/modules/automation/automation-repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "logs";

    if (mode === "queue") {
      const queue = await listAutomationQueue();

      return NextResponse.json({
        ok: true,
        queue,
      });
    }

    const logs = await listAutomationLogs();

    return NextResponse.json({
      ok: true,
      logs,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil data automation.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}