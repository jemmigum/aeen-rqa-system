import { buildBillingBuckets, buildBillingSummary, sortForCollectionPriority } from "@/lib/modules/invoices/invoice-dashboard-helpers";
import { listInvoices } from "@/lib/modules/invoices/invoice-repository";
import type { BillingOverviewResponse } from "@/types/admin-billing";

export async function getBillingOverview(
  tenantId: string,
): Promise<BillingOverviewResponse> {
  const invoiceResponse = await listInvoices(tenantId, { limit: 500 });

  const items = invoiceResponse.items;
  const sorted = sortForCollectionPriority(items);

  return {
    ok: true,
    tenantId,
    summary: buildBillingSummary(items),
    buckets: buildBillingBuckets(items),
    topUnpaid: sorted
      .filter((item) => item.outstandingAmount > 0)
      .slice(0, 8),
    topOverdue: sorted
      .filter((item) => item.status === "overdue")
      .slice(0, 8),
    latestInvoices: [...items]
      .sort((a, b) => {
        const aTime = new Date(a.createdAt ?? 0).getTime();
        const bTime = new Date(b.createdAt ?? 0).getTime();
        return bTime - aTime;
      })
      .slice(0, 8),
    generatedAt: new Date().toISOString(),
  };
}