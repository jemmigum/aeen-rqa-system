import type { InvoiceListItem } from "@/types/invoice";

export interface BillingOverviewSummary {
  totalInvoices: number;
  totalAmount: number;
  totalPaidAmount: number;
  totalOutstandingAmount: number;
  paidCount: number;
  unpaidCount: number;
  partialCount: number;
  overdueCount: number;
  criticalCount: number;
  collectionRatePercent: number;
}

export interface BillingBucketItem {
  key: "paid" | "partial" | "upcoming" | "overdue" | "critical";
  label: string;
  count: number;
  totalAmount: number;
}

export interface BillingOverviewResponse {
  ok: true;
  tenantId: string;
  summary: BillingOverviewSummary;
  buckets: BillingBucketItem[];
  topUnpaid: InvoiceListItem[];
  topOverdue: InvoiceListItem[];
  latestInvoices: InvoiceListItem[];
  generatedAt: string;
}