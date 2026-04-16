import type {
  ParentPortalHeatmapCell,
  ParentPortalInvoiceItem,
  ParentPortalMurajaahSummary,
  ParentPortalNotificationItem,
  ParentPortalPaymentItem,
  ParentPortalReminderItem,
  ParentPortalTahfizhSummary,
  ParentPortalTilawahSummary,
} from "@/types/parent-portal";

function toNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toIso(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
    return value;
  }

  if (
    value &&
    typeof value === "object" &&
    "toDate" in (value as Record<string, unknown>) &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  return "";
}

function sortIsoDesc<T extends { createdAt?: string; scheduledAt?: string; paidAt?: string }>(
  items: T[]
) {
  return [...items].sort((a, b) => {
    const left = String(b.createdAt || b.scheduledAt || b.paidAt || "");
    const right = String(a.createdAt || a.scheduledAt || a.paidAt || "");
    return left.localeCompare(right, "id");
  });
}

export function buildHeatmapStrengthLabel(totalMinutes: number): ParentPortalHeatmapCell["strengthLabel"] {
  if (totalMinutes >= 90) return "Sangat Kuat";
  if (totalMinutes >= 45) return "Kuat";
  if (totalMinutes >= 20) return "Cukup";
  return "Lemah";
}

export function buildMurajaahHeatmap(logs: Record<string, unknown>[]): ParentPortalHeatmapCell[] {
  const minutesByPage = new Map<number, number>();

  for (const log of logs) {
    const page = toNumber(
      log.page ||
        log.pageNumber ||
        log.startPage ||
        log.targetPage ||
        0
    );
    const minutes = toNumber(
      log.totalMinutes ||
        log.minutes ||
        log.durationMinutes ||
        log.repeatMinutes ||
        0
    );

    if (page <= 0) continue;
    minutesByPage.set(page, (minutesByPage.get(page) || 0) + minutes);
  }

  return Array.from(minutesByPage.entries())
    .map(([page, totalMinutes]) => ({
      page,
      totalMinutes,
      strengthLabel: buildHeatmapStrengthLabel(totalMinutes),
    }))
    .sort((a, b) => a.page - b.page);
}

export function buildMurajaahSummary(logs: Record<string, unknown>[]): ParentPortalMurajaahSummary {
  const heatmap = buildMurajaahHeatmap(logs);
  const totalMinutes = heatmap.reduce((total, item) => total + item.totalMinutes, 0);

  const strongestPages = [...heatmap]
    .sort((a, b) => b.totalMinutes - a.totalMinutes)
    .slice(0, 5);

  const weakestPages = [...heatmap]
    .sort((a, b) => a.totalMinutes - b.totalMinutes)
    .slice(0, 5);

  return {
    totalSessions: logs.length,
    totalMinutes,
    strongestPages,
    weakestPages,
    heatmap,
  };
}

export function buildTahfizhSummary(logs: Record<string, unknown>[]): ParentPortalTahfizhSummary {
  const latest = sortIsoDesc(
    logs.map((item) => ({
      createdAt: toIso(item.createdAt || item.submittedAt || item.date || ""),
      surahName:
        typeof item.surahName === "string"
          ? item.surahName
          : typeof item.surah === "string"
          ? item.surah
          : "-",
      ayahFrom: toNumber(item.ayahFrom || item.startAyah || 0),
      ayahTo: toNumber(item.ayahTo || item.endAyah || 0),
    }))
  )[0];

  return {
    totalEntries: logs.length,
    latestSurah: latest?.surahName || "-",
    latestAyahRange:
      latest && latest.ayahFrom > 0
        ? `${latest.ayahFrom}${latest.ayahTo > 0 ? ` - ${latest.ayahTo}` : ""}`
        : "-",
    totalSetorCount: logs.length,
  };
}

export function buildTilawahSummary(logs: Record<string, unknown>[]): ParentPortalTilawahSummary {
  const totalMinutes = logs.reduce((total, item) => {
    return (
      total +
      toNumber(item.totalMinutes || item.minutes || item.durationMinutes || 0)
    );
  }, 0);

  return {
    totalSessions: logs.length,
    totalMinutes,
    averageMinutesPerSession:
      logs.length > 0 ? Math.round(totalMinutes / logs.length) : 0,
  };
}

export function normalizeReminderItems(items: Record<string, unknown>[]): ParentPortalReminderItem[] {
  return sortIsoDesc(
    items.map((item) => ({
      id: String(item.id || ""),
      title: String(item.title || "Reminder"),
      message: String(item.message || ""),
      status: String(item.status || "queued"),
      priority: String(item.priority || ""),
      scheduledAt: toIso(item.scheduledAt || item.scheduledAtSort || item.createdAt || ""),
      reasonLabel: String(item.reasonLabel || ""),
      actionLabel: String(item.actionLabel || ""),
    }))
  );
}

export function normalizeNotificationItems(
  items: Record<string, unknown>[]
): ParentPortalNotificationItem[] {
  return sortIsoDesc(
    items.map((item) => ({
      id: String(item.id || ""),
      title: String(item.title || "Notifikasi"),
      message: String(item.message || ""),
      isRead: Boolean(item.isRead),
      createdAt: toIso(item.createdAt || item.updatedAt || ""),
    }))
  );
}

export function normalizeInvoiceItems(
  items: Record<string, unknown>[]
): ParentPortalInvoiceItem[] {
  return [...items]
    .map((item) => ({
      id: String(item.id || ""),
      invoiceNumber: String(item.invoiceNumber || item.code || "-"),
      status: String(item.status || "unpaid"),
      totalAmount: toNumber(item.totalAmount || item.amount || 0),
      paidAmount: toNumber(item.paidAmount || 0),
      outstandingAmount: toNumber(item.outstandingAmount || item.remainingAmount || 0),
      dueDate: toIso(item.dueDate || ""),
      xenditPaymentUrl: String(item.xenditInvoiceUrl || item.paymentUrl || ""),
    }))
    .sort((a, b) => String(b.dueDate || "").localeCompare(String(a.dueDate || ""), "id"));
}

export function normalizePaymentItems(
  items: Record<string, unknown>[]
): ParentPortalPaymentItem[] {
  return sortIsoDesc(
    items.map((item) => ({
      id: String(item.id || ""),
      invoiceId: String(item.invoiceId || ""),
      invoiceNumber: String(item.invoiceNumber || ""),
      amount: toNumber(item.amount || item.paidAmount || 0),
      method: String(item.method || item.paymentMethod || ""),
      status: String(item.status || "paid"),
      paidAt: toIso(item.paidAt || item.createdAt || ""),
      createdAt: toIso(item.createdAt || ""),
    }))
  );
}

export function countUnreadNotifications(items: ParentPortalNotificationItem[]) {
  return items.filter((item) => !item.isRead).length;
}

export function countOverdueInvoices(items: ParentPortalInvoiceItem[]) {
  return items.filter((item) => item.status === "overdue").length;
}

export function sumOutstandingInvoices(items: ParentPortalInvoiceItem[]) {
  return items.reduce((total, item) => total + Number(item.outstandingAmount || 0), 0);
}

export function sumPaidPayments(items: ParentPortalPaymentItem[]) {
  return items.reduce((total, item) => total + Number(item.amount || 0), 0);
}