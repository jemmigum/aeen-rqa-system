import "server-only";

import type { NextRequest } from "next/server";
import { runAutomationEngine } from "@/lib/modules/automation/automation-runner";
import type { AutomationScheduleResponse } from "@/types/automation";

function getCronSecret() {
  return process.env.AUTOMATION_CRON_SECRET || "";
}

export function authorizeAutomationSchedule(request: NextRequest) {
  const configuredSecret = getCronSecret();

  if (!configuredSecret) {
    return {
      ok: true,
      reason: "AUTOMATION_CRON_SECRET belum di-set. Mode dev diizinkan.",
    };
  }

  const authorization = request.headers.get("authorization") || "";
  const xCronKey = request.headers.get("x-automation-cron-key") || "";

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
    reason: "Unauthorized automation schedule request.",
  };
}

export async function runAutomationScheduleJob(): Promise<AutomationScheduleResponse> {
  const result = await runAutomationEngine();

  return {
    ok: true,
    message: "Automation scheduler harian berhasil dijalankan.",
    result: {
      ok: true,
      message: "Automation engine berhasil dijalankan oleh scheduler.",
      queued: result.queued,
      processed: result.processed,
      success: result.success,
      failed: result.failed,
      skipped: result.skipped,
      queue: result.queue,
      logs: result.logs,
    },
  };
}