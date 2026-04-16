import { NextResponse, type NextRequest } from "next/server";
import { retryAutomationQueueItem } from "@/lib/modules/automation/automation-runner";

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
          message: "Queue ID wajib diisi.",
        },
        { status: 400 }
      );
    }

    const item = await retryAutomationQueueItem({ id });

    return NextResponse.json({
      ok: true,
      message: "Automation queue berhasil di-retry.",
      item,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal retry automation queue.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}