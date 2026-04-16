import type { BillingOverviewResponse } from "@/types/admin-billing";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function getAdminBillingOverview(params?: {
  tenantId?: string;
}): Promise<BillingOverviewResponse> {
  const tenantId = params?.tenantId || DEFAULT_TENANT_ID;

  const response = await fetch(
    `/api/admin/billing-overview?tenantId=${tenantId}`,
    {
      method: "GET",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error("Gagal mengambil billing overview");
  }

  return response.json();
}