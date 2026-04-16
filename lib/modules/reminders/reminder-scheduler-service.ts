import "server-only";

import type { NextRequest } from "next/server";
import {
  rebuildReminderQueue,
  processReminderQueue,
} from "@/lib/modules/reminders/reminder-repository";
import { buildReminderSummary } from "@/lib/modules/reminders/reminder-helpers";
import type { ReminderCronResponse } from "@/types/reminder";

function getCronSecret() {
  return process.env.REMINDER_CRON_SECRET || "";
}

export function authorizeReminderCron(request: NextRequest) {
  const configuredSecret = getCronSecret();

  if (!configuredSecret) {
    return {
      ok: true,
      reason: "REMINDER_CRON_SECRET belum di-set. Mode dev diizinkan.",
    };
  }

  const authorization = request.headers.get("authorization") || "";
  const xCronKey = request.headers.get("x-reminder-cron-key") || "";

  const bearerValue = authorization.startsWith("Bearer ")
    ? authorization.replace("Bearer ", "").trim()
    : "";

  if (bearerValue === configuredSecret || xCronKey === configuredSecret) {
    return {
      ok: true,
      reason: "Authorized",
    };
  }

  return {
    ok: false,
    reason: "Unauthorized cron request.",
  };
}

export async function runReminderCronJob(): Promise<ReminderCronResponse> {
  const rebuilt = await rebuildReminderQueue();
  const processed = await processReminderQueue();

  return {
    ok: true,
    message: "Reminder scheduler harian berhasil dijalankan.",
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
  };
}