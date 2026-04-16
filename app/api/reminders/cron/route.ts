import { NextResponse, type NextRequest } from "next/server";
import {
  authorizeReminderCron,
  runReminderCronJob,
} from "@/lib/modules/reminders/reminder-scheduler-service";

export async function POST(request: NextRequest) {
  try {
    const authorization = authorizeReminderCron(request);

    if (!authorization.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: authorization.reason,
        },
        { status: 401 }
      );
    }

    const result = await runReminderCronJob();

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal menjalankan cron reminder.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}