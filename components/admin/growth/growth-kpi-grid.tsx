import { Gift, Share2, TrendingUp, Users } from "lucide-react";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import type { GrowthOverview } from "@/types/growth";

export function GrowthKpiGrid({
  overview,
}: {
  overview: GrowthOverview;
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        title="Total Referral"
        value={String(overview.totalReferrals)}
        helper={`${overview.convertedReferrals} converted`}
        icon={<Share2 className="h-5 w-5" />}
      />
      <KpiCard
        title="Affiliate Leads"
        value={String(overview.totalAffiliateLeads)}
        helper={`${overview.convertedAffiliateLeads} converted`}
        icon={<Users className="h-5 w-5" />}
      />
      <KpiCard
        title="Upsell Aktif"
        value={String(overview.totalActiveUpsells)}
        helper="Offer yang aktif dijual"
        icon={<Gift className="h-5 w-5" />}
      />
      <KpiCard
        title="Growth Engine"
        value="ON"
        helper="Referral + affiliate + upsell"
        icon={<TrendingUp className="h-5 w-5" />}
        tone="success"
      />
    </div>
  );
}