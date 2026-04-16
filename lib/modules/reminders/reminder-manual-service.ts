import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerDocRef } from "@/lib/firestore/server-collections";
import type { ReminderChannel, ReminderQueueItem } from "@/types/reminder";
import { getReminderById } from "@/lib/modules/reminders/reminder-repository";
import { deliverReminderItem } from "@/lib/modules/reminders/reminder-queue-service";

function nowIso() {
  return new Date().toISOString();
}

function normalizeChannels(
  item: ReminderQueueItem,
  forceChannels?: ReminderChannel[]
): ReminderChannel[] {
  if (Array.isArray(forceChannels) && forceChannels.length > 0) {
    return Array.from(new Set(forceChannels));
  }

  return Array.from(new Set(item.channel || ["dashboard"]));
}

export async function manualSendReminderById(params: {
  id: string;
  tenantId?: string;
  forceChannels?: ReminderChannel[];
}): Promise<ReminderQueueItem> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const existing = await getReminderById(params.id, tenantId);

  if (!existing) {
    throw new Error("Reminder tidak ditemukan.");
  }

  const processingItem: ReminderQueueItem = {
    ...existing,
    channel: normalizeChannels(existing, params.forceChannels),
    status: "processing",
    attemptCount: Number(existing.attemptCount || 0) + 1,
    lastAttemptAt: nowIso(),
    lastError: "",
    updatedAt: nowIso(),
  };

  const processingRef = getServerDocRef("reminderQueue", existing.id, tenantId);
  if (processingRef) {
    await processingRef.set(processingItem, { merge: true });
  }

  const delivery = await deliverReminderItem({
    tenantId,
    item: processingItem,
  });

  const updatedItem: ReminderQueueItem = {
    ...processingItem,
    status: delivery.nextStatus,
    processedAt: delivery.nextStatus === "sent" ? nowIso() : processingItem.processedAt || "",
    lastError: delivery.errorMessage,
    lastDeliveryChannel: delivery.lastDeliveryChannel,
    deliveredChannels: delivery.deliveredChannels,
    updatedAt: nowIso(),
  };

  const updatedRef = getServerDocRef("reminderQueue", existing.id, tenantId);
  if (updatedRef) {
    await updatedRef.set(updatedItem, { merge: true });
  }

  return updatedItem;
}