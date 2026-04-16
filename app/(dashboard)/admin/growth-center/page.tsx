"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { GrowthKpiGrid } from "@/components/admin/growth/growth-kpi-grid";
import { GrowthListCard } from "@/components/admin/growth/growth-list-card";
import {
  getGrowthAffiliateApi,
  getGrowthOverviewApi,
  getGrowthReferralsApi,
  getGrowthUpsellsApi,
} from "@/lib/api/growth";
import type {
  AffiliateLead,
  GrowthOverview,
  ReferralLead,
  UpsellOffer,
} from "@/types/growth";

export default function GrowthCenterPage() {
  const [overview, setOverview] = useState<GrowthOverview | null>(null);
  const [referrals, setReferrals] = useState<ReferralLead[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliateLead[]>([]);
  const [upsells, setUpsells] = useState<UpsellOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadGrowthCenter() {
    try {
      setIsLoading(true);
      setError("");

      const [
        overviewResponse,
        referralsResponse,
        affiliateResponse,
        upsellResponse,
      ] = await Promise.all([
        getGrowthOverviewApi(),
        getGrowthReferralsApi(),
        getGrowthAffiliateApi(),
        getGrowthUpsellsApi(),
      ]);

      setOverview(overviewResponse.overview);
      setReferrals(referralsResponse.referrals);
      setAffiliates(affiliateResponse.affiliates);
      setUpsells(upsellResponse.upsells);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat growth center");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadGrowthCenter();
  }, []);

  return (
    <DashboardShell>
      <Topbar
        title="Growth Center"
        subtitle="Referral, affiliate, dan upsell AEEN dalam satu panel."
      />

      {isLoading ? (
        <LoadingState title="Memuat growth center" />
      ) : error || !overview ? (
        <ErrorState
          title="Gagal memuat growth center"
          description={error || "Data growth belum tersedia."}
          onAction={() => void loadGrowthCenter()}
        />
      ) : (
        <>
          <GrowthKpiGrid overview={overview} />

          <div className="mt-5 grid gap-5 xl:grid-cols-3">
            <GrowthListCard
              eyebrow="Referrals"
              title="Referral Leads"
              description="Lead yang datang dari orang tua / siswa."
              items={referrals.slice(0, 8).map((item) => ({
                id: item.id,
                title: item.referredName,
                subtitle: item.parentName,
                status: item.status,
                helper: item.referredProgramInterest || "Belum ada minat program",
              }))}
              emptyText="Belum ada referral leads."
            />

            <GrowthListCard
              eyebrow="Affiliate"
              title="Affiliate Leads"
              description="Lead dari kode affiliate produk AEEN."
              items={affiliates.slice(0, 8).map((item) => ({
                id: item.id,
                title: item.leadName,
                subtitle: `${item.affiliateName} • ${item.affiliateCode}`,
                status: item.status,
                helper: item.productType,
              }))}
              emptyText="Belum ada affiliate leads."
            />

            <GrowthListCard
              eyebrow="Upsell"
              title="Upsell Offers"
              description="Offer aktif yang sedang dipakai untuk growth."
              items={upsells.slice(0, 8).map((item) => ({
                id: item.id,
                title: item.title,
                subtitle: item.type,
                status: item.isActive ? "active" : "inactive",
                helper: item.priceLabel,
              }))}
              emptyText="Belum ada upsell aktif."
            />
          </div>
        </>
      )}
    </DashboardShell>
  );
}