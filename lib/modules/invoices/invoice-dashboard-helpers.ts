import type { BillingBucketItem, BillingOverviewSummary } from "@/types/admin-billing";
import type { InvoiceListItem } from "@/types/invoice";

export function buildBillingSummary(items: InvoiceListItem[]): BillingOverviewSummary {
  const totalInvoices = items.length;
  const totalAmount = items.reduce((sum, item) => sum + item.totalAmount, 0);
  const totalPaidAmount = items.reduce((sum, item) => sum + item.paidAmount, 0);
  const totalOutstandingAmount = items.reduce(
    (sum, item) => sum + item.outstandingAmount,
    0,
  );

  const paidCount = items.filter((item) => item.outstandingAmount <= 0).length;
  const unpaidCount = items.filter((item) => item.operationalSnapshot.unpaid).length;
  const partialCount = items.filter(
    (item) => item.paidAmount > 0 && item.outstandingAmount > 0,
  ).length;
  const overdueCount = items.filter((item) => item.status === "overdue").length;
  const criticalCount = items.filter(
    (item) => item.operationalSnapshot.urgency === "critical",
  ).length;

  const collectionRatePercent =
    totalAmount > 0 ? Math.round((totalPaidAmount / totalAmount) * 100) : 0;

  return {
    totalInvoices,
    totalAmount,
    totalPaidAmount,
    totalOutstandingAmount,
    paidCount,
    unpaidCount,
    partialCount,
    overdueCount,
    criticalCount,
    collectionRatePercent,
  };
}

export function buildBillingBuckets(items: InvoiceListItem[]): BillingBucketItem[] {
  return [
    {
      key: "paid",
      label: "Paid",
      count: items.filter((item) => item.outstandingAmount <= 0).length,
      totalAmount: items
        .filter((item) => item.outstandingAmount <= 0)
        .reduce((sum, item) => sum + item.totalAmount, 0),
    },
    {
      key: "partial",
      label: "Partial",
      count: items.filter((item) => item.paidAmount > 0 && item.outstandingAmount > 0).length,
      totalAmount: items
        .filter((item) => item.paidAmount > 0 && item.outstandingAmount > 0)
        .reduce((sum, item) => sum + item.outstandingAmount, 0),
    },
    {
      key: "upcoming",
      label: "Upcoming",
      count: items.filter(
        (item) =>
          item.outstandingAmount > 0 &&
          item.status !== "overdue" &&
          item.operationalSnapshot.unpaid,
      ).length,
      totalAmount: items
        .filter(
          (item) =>
            item.outstandingAmount > 0 &&
            item.status !== "overdue" &&
            item.operationalSnapshot.unpaid,
        )
        .reduce((sum, item) => sum + item.outstandingAmount, 0),
    },
    {
      key: "overdue",
      label: "Overdue",
      count: items.filter((item) => item.status === "overdue").length,
      totalAmount: items
        .filter((item) => item.status === "overdue")
        .reduce((sum, item) => sum + item.outstandingAmount, 0),
    },
    {
      key: "critical",
      label: "Critical",
      count: items.filter((item) => item.operationalSnapshot.urgency === "critical").length,
      totalAmount: items
        .filter((item) => item.operationalSnapshot.urgency === "critical")
        .reduce((sum, item) => sum + item.outstandingAmount, 0),
    },
  ];
}

export function sortForCollectionPriority(items: InvoiceListItem[]): InvoiceListItem[] {
  const urgencyRank = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
  } as const;

  return [...items].sort((a, b) => {
    const overdueDelta =
      (b.operationalSnapshot.daysOverdue ?? 0) - (a.operationalSnapshot.daysOverdue ?? 0);
    if (overdueDelta !== 0) return overdueDelta;

    const urgencyDelta =
      urgencyRank[b.operationalSnapshot.urgency] - urgencyRank[a.operationalSnapshot.urgency];
    if (urgencyDelta !== 0) return urgencyDelta;

    return b.outstandingAmount - a.outstandingAmount;
  });
}