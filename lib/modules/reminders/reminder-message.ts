import type { ReminderChannel, ReminderQueueItem } from "@/types/reminder";

function formatCurrency(value?: number) {
  if (typeof value !== "number") return "-";
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

function formatDate(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function buildReminderDeliveryTitle(item: ReminderQueueItem) {
  if (item.type === "invoice_overdue") {
    return `Tagihan overdue: ${item.sourceLabel}`;
  }

  if (item.type === "invoice_due_today") {
    return `Tagihan jatuh tempo hari ini: ${item.sourceLabel}`;
  }

  if (item.type === "invoice_upcoming") {
    return `Pengingat tagihan: ${item.sourceLabel}`;
  }

  return item.title;
}

export function buildReminderDeliveryMessage(
  item: ReminderQueueItem,
  channel: ReminderChannel
) {
  const channelLabel =
    channel === "dashboard" ? "dashboard" : channel === "wa" ? "WhatsApp" : "email";

  if (
    item.type === "invoice_upcoming" ||
    item.type === "invoice_due_today" ||
    item.type === "invoice_overdue"
  ) {
    return [
      `${item.targetName}, ini pengingat pembayaran ${item.sourceLabel}.`,
      item.reasonLabel ? `Status: ${item.reasonLabel}.` : "",
      item.dueDate ? `Jatuh tempo: ${formatDate(item.dueDate)}.` : "",
      typeof item.outstandingAmount === "number"
        ? `Sisa tagihan: ${formatCurrency(item.outstandingAmount)}.`
        : "",
      `Channel proses: ${channelLabel}.`,
    ]
      .filter(Boolean)
      .join(" ");
  }

  return [item.title, item.message, `Channel proses: ${channelLabel}.`]
    .filter(Boolean)
    .join(" ");
}

export function buildReminderLogPreview(item: ReminderQueueItem) {
  return [item.title, item.message].filter(Boolean).join(" — ").slice(0, 280);
}