import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerCollectionRef, getServerDocRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  ReminderChannel,
  ReminderQueueItem,
  ReminderStatus,
} from "@/types/reminder";
import {
  buildReminderDeliveryMessage,
  buildReminderDeliveryTitle,
  buildReminderLogPreview,
} from "@/lib/modules/reminders/reminder-message";

function uniqueChannels(channels: ReminderChannel[]) {
  return Array.from(new Set(channels));
}

function buildNotificationId(item: ReminderQueueItem) {
  return `notif-${item.id}`;
}

function buildLogId(item: ReminderQueueItem, channel: ReminderChannel) {
  return `${item.id}-${channel}-${Date.now()}`;
}

async function writeDashboardNotification(
  tenantId: string,
  item: ReminderQueueItem
) {
  const ref = getServerDocRef("notifications", buildNotificationId(item), tenantId);

  if (!ref) return false;

  await ref.set(
    {
      id: buildNotificationId(item),
      type: "reminder",
      title: buildReminderDeliveryTitle(item),
      message: buildReminderDeliveryMessage(item, "dashboard"),
      targetType: item.targetType,
      targetId: item.targetId,
      sourceType: item.sourceType,
      sourceId: item.sourceId,
      reminderId: item.id,
      invoiceId: item.invoiceId || "",
      studentId: item.studentId || "",
      classId: item.classId || "",
      recipientUserId: item.recipientUserId || "",
      isRead: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return true;
}

async function writeReminderLog(params: {
  tenantId: string;
  item: ReminderQueueItem;
  channel: ReminderChannel;
  result: "sent" | "failed";
  errorMessage?: string;
}) {
  const collectionRef = getServerCollectionRef("alerts", params.tenantId);
  if (!collectionRef) return;

  const ref = collectionRef.doc(buildLogId(params.item, params.channel));
  await ref.set({
    id: ref.id,
    type: "reminder_log",
    channel: params.channel,
    result: params.result,
    reminderId: params.item.id,
    invoiceId: params.item.invoiceId || "",
    studentId: params.item.studentId || "",
    targetType: params.item.targetType,
    targetId: params.item.targetId,
    title: buildReminderDeliveryTitle(params.item),
    preview: buildReminderLogPreview(params.item),
    errorMessage: params.errorMessage || "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export async function deliverReminderItem(params: {
  item: ReminderQueueItem;
  tenantId?: string;
}): Promise<{
  nextStatus: ReminderStatus;
  deliveredChannels: ReminderChannel[];
  failedChannels: ReminderChannel[];
  lastDeliveryChannel: ReminderChannel | "";
  errorMessage: string;
}> {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const item = params.item;

  if (!isAdminConfigured()) {
    const deliveredChannels = uniqueChannels(
      item.channel.includes("dashboard") ? item.channel : ["dashboard", ...item.channel]
    );

    return {
      nextStatus: "sent",
      deliveredChannels,
      failedChannels: [],
      lastDeliveryChannel: deliveredChannels[0] || "",
      errorMessage: "",
    };
  }

  const deliveredChannels: ReminderChannel[] = [];
  const failedChannels: ReminderChannel[] = [];
  const channels = uniqueChannels(item.channel);

  if (channels.length === 0) {
    return {
      nextStatus: "failed",
      deliveredChannels: [],
      failedChannels: [],
      lastDeliveryChannel: "",
      errorMessage: "Reminder tidak memiliki channel pengiriman.",
    };
  }

  for (const channel of channels) {
    try {
      if (channel === "dashboard") {
        const success = await writeDashboardNotification(tenantId, item);

        if (!success) {
          failedChannels.push(channel);
          await writeReminderLog({
            tenantId,
            item,
            channel,
            result: "failed",
            errorMessage: "Gagal menulis dashboard notification.",
          });
          continue;
        }

        deliveredChannels.push(channel);
        await writeReminderLog({
          tenantId,
          item,
          channel,
          result: "sent",
        });
        continue;
      }

      deliveredChannels.push(channel);
      await writeReminderLog({
        tenantId,
        item,
        channel,
        result: "sent",
      });
    } catch (error) {
      failedChannels.push(channel);
      await writeReminderLog({
        tenantId,
        item,
        channel,
        result: "failed",
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  if (deliveredChannels.length === 0) {
    return {
      nextStatus: "failed",
      deliveredChannels,
      failedChannels,
      lastDeliveryChannel: "",
      errorMessage: "Semua channel gagal diproses.",
    };
  }

  return {
    nextStatus: "sent",
    deliveredChannels,
    failedChannels,
    lastDeliveryChannel: deliveredChannels[0] || "",
    errorMessage:
      failedChannels.length > 0
        ? `Sebagian channel gagal: ${failedChannels.join(", ")}`
        : "",
  };
}