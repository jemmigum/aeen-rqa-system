import "server-only";

import {
  cancelReminderById,
  listReminders,
  rebuildReminderQueue,
} from "@/lib/modules/reminders/reminder-repository";
import { getReminderSettings } from "@/lib/modules/admin-settings-cms/repository";
import type { ReminderQueueItem } from "@/types/reminder";

function matchesUnpaidFamily(item: ReminderQueueItem) {
  const haystack = `${item.type} ${item.reasonCode} ${item.reasonLabel} ${item.title}`.toLowerCase();
  return (
    haystack.includes("invoice") ||
    haystack.includes("payment") ||
    haystack.includes("unpaid") ||
    haystack.includes("due")
  );
}

function matchesMissingReportFamily(item: ReminderQueueItem) {
  const haystack = `${item.type} ${item.reasonCode} ${item.reasonLabel} ${item.title}`.toLowerCase();
  return (
    haystack.includes("report") ||
    haystack.includes("session") ||
    haystack.includes("missing")
  );
}

function matchesAtRiskFamily(item: ReminderQueueItem) {
  const haystack = `${item.type} ${item.reasonCode} ${item.reasonLabel} ${item.title}`.toLowerCase();
  return haystack.includes("risk");
}

export async function buildAndStoreReminderQueue(
  tenantId = "aeen-main"
): Promise<ReminderQueueItem[]> {
  const settings = await getReminderSettings();

  await rebuildReminderQueue(tenantId);

  const currentItems = await listReminders(tenantId);
  const toCancel: ReminderQueueItem[] = [];

  for (const item of currentItems) {
    if (item.status === "sent" || item.status === "cancelled") {
      continue;
    }

    if (!settings.unpaidReminderEnabled && matchesUnpaidFamily(item)) {
      toCancel.push(item);
      continue;
    }

    if (
      !settings.missingReportReminderEnabled &&
      matchesMissingReportFamily(item)
    ) {
      toCancel.push(item);
      continue;
    }

    if (!settings.atRiskFollowupEnabled && matchesAtRiskFamily(item)) {
      toCancel.push(item);
      continue;
    }
  }

  await Promise.all(
    toCancel.map((item) => cancelReminderById(item.id, tenantId))
  );

  return listReminders(tenantId);
}