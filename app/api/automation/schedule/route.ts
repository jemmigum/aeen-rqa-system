import { NextResponse, type NextRequest } from "next/server";
import {
  authorizeAutomationSchedule,
  runAutomationScheduleJob,
} from "@/lib/modules/automation/automation-scheduler";

export async function POST(request: NextRequest) {
  try {
    const authorization = authorizeAutomationSchedule(request);

    if (!authorization.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: authorization.reason,
        },
        { status: 401 }
      );
    }

    const result = await runAutomationScheduleJob();

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal menjalankan automation scheduler.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}