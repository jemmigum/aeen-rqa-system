import "server-only";

import {
  cancelReminderById,
  listReminders,
  processReminderQueue,
} from "@/lib/modules/reminders/reminder-repository";
import { getReminderSettings } from "@/lib/modules/admin-settings-cms/repository";
import type { ReminderQueueItem } from "@/types/reminder";

export type ReminderRunResult = {
  processed: number;
  skippedByRetryLimit: number;
  sent: number;
  failed: number;
  remainingQueued: number;
};

function exceedsRetryLimit(item: ReminderQueueItem, retryLimit: number) {
  return Number(item.attemptCount || 0) >= retryLimit;
}

export async function runPendingReminderQueue(
  tenantId = "aeen-main"
): Promise<ReminderRunResult> {
  const settings = await getReminderSettings();
  const retryLimit = Math.max(1, Number(settings.retryLimit || 3));

  const items = await listReminders(tenantId);
  const blocked = items.filter(
    (item) => item.status === "queued" && exceedsRetryLimit(item, retryLimit)
  );

  await Promise.all(
    blocked.map((item) => cancelReminderById(item.id, tenantId))
  );

  const result = await processReminderQueue(tenantId);

  return {
    processed: result.sent + result.failed,
    skippedByRetryLimit: blocked.length,
    sent: result.sent,
    failed: result.failed,
    remainingQueued: result.remainingQueued,
  };
}