"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Gift,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";

type ProgramDistributionItem = {
  program: string;
  total: number;
};

type BillingDistributionItem = {
  billingPeriod: string;
  total: number;
};

type MemberStatusDistributionItem = {
  status: string;
  total: number;
};

type ControlTowerResponse = {
  ok?: boolean;
  snapshotAt?: string;
  overview?: {
    totalMembers: number;
    totalActive: number;
    totalInactive: number;
    totalCandidate: number;
    totalAffiliateEligible: number;
    totalAffiliateActive: number;
    totalWithFreeEbook: number;
    totalWithHeatmapAccess: number;
    totalWithEcourseAccess: number;
    totalWithWebinarAccess: number;
  };
  health?: {
    activeRate: number;
    inactiveRate: number;
    candidateRate: number;
    affiliateEligibleRate: number;
    heatmapAccessRate: number;
    ecourseAccessRate: number;
    webinarAccessRate: number;
  };
  distributions?: {
    byProgram: ProgramDistributionItem[];
    byBillingPeriod: BillingDistributionItem[];
    byMemberStatus: MemberStatusDistributionItem[];
  };
  watchlists?: {
    activationCandidates: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
      initialPaymentStatus: string;
      billingStatus: string;
      billingPeriod: string;
    }>;
    inactiveButAffiliateReady: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
      affiliateStatus: string;
    }>;
    activeWithoutHeatmap: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
    }>;
    activeWithoutEcourse: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
    }>;
    unpaidOrUnknownBilling: Array<{
      studentId: string;
      fullName: string;
      program: string;
      className: string;
      billingStatus: string;
      nextDueDate: string;
    }>;
  };
  message?: string;
};

function MiniProgress({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="space-y-2 rounded-[18px] border border-[var(--border)] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-[var(--foreground)]">{label}</p>
        <p className="text-[13px] font-semibold text-[var(--foreground)]">
          {value}%
        </p>
      </div>
      <div className="h-2.5 rounded-full bg-[var(--muted)]">
        <div
          className="h-2.5 rounded-full bg-[var(--brand-primary)] transition-all"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

function WatchlistCard({
  title,
  description,
  items,
  emptyText,
  children,
}: {
  title: string;
  description: string;
  items: unknown[];
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Watchlist"
        title={title}
        description={description}
      />
      <PremiumCardBody className="space-y-3">
        {items.length ? (
          children
        ) : (
          <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
            {emptyText}
          </div>
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}

export default function AdminControlTowerPage() {
  const [data, setData] = useState<ControlTowerResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/control-tower", {
        cache: "no-store",
      });

      const json = (await response.json()) as ControlTowerResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat control tower");
      }

      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat control tower",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const snapshotText = useMemo(() => {
    if (!data?.snapshotAt) return "-";
    const date = new Date(data.snapshotAt);

    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }, [data?.snapshotAt]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Control Tower"
          subtitle="Memuat ringkasan member area dan operasional reactivation."
        />
        <LoadingState title="Memuat control tower" />
      </DashboardShell>
    );
  }

  if (error && !data) {
    return (
      <DashboardShell>
        <Topbar
          title="Control Tower"
          subtitle="Ringkasan member area dan operasional reactivation."
        />
        <ErrorState
          title="Gagal memuat control tower"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  const overview = data?.overview;
  const health = data?.health;
  const distributions = data?.distributions;
  const watchlists = data?.watchlists;

  return (
    <DashboardShell>
      <Topbar
        title="Control Tower"
        subtitle="Dashboard owner untuk melihat kesehatan database member, readiness aktivasi, dan peluang reactivation."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <Sparkles className="h-3.5 w-3.5" />
                Owner Snapshot
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Lihat seberapa sehat member area Anda dari satu layar
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Fokus awal bukan sekadar jumlah siswa, tapi siapa yang aktif,
                siapa siap diaktifkan, siapa layak masuk affiliate, dan bonus
                akses mana yang masih bolong.
              </p>

              <p className="mt-3 text-[12px] text-[var(--muted-foreground)]">
                Snapshot terakhir:{" "}
                <span className="font-medium text-[var(--foreground)]">
                  {snapshotText}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Link href="/admin/members">
                <Button variant="secondary">
                  Members
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/admin/members/import">
                <Button>Import Data</Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Members"
            value={`${overview?.totalMembers ?? 0}`}
            helper="Seluruh database member"
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            title="Active Members"
            value={`${overview?.totalActive ?? 0}`}
            helper={`${health?.activeRate ?? 0}% dari total member`}
            icon={<ShieldCheck className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Active Candidates"
            value={`${overview?.totalCandidate ?? 0}`}
            helper={`${health?.candidateRate ?? 0}% siap diproses`}
            icon={<Activity className="h-5 w-5" />}
            tone="warning"
          />
          <KpiCard
            title="Affiliate Eligible"
            value={`${overview?.totalAffiliateEligible ?? 0}`}
            helper={`${health?.affiliateEligibleRate ?? 0}% siap dipelihara`}
            icon={<Gift className="h-5 w-5" />}
            tone="success"
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Health Rates"
              title="Kesehatan akses member"
              description="Semakin rapi angka ini, semakin mudah kontrol reactivation dan monetization."
            />
            <PremiumCardBody className="grid gap-3 md:grid-cols-2">
              <MiniProgress
                label="Active Rate"
                value={health?.activeRate ?? 0}
              />
              <MiniProgress
                label="Inactive Rate"
                value={health?.inactiveRate ?? 0}
              />
              <MiniProgress
                label="Heatmap Access Rate"
                value={health?.heatmapAccessRate ?? 0}
              />
              <MiniProgress
                label="eCourse Access Rate"
                value={health?.ecourseAccessRate ?? 0}
              />
              <MiniProgress
                label="Webinar Access Rate"
                value={health?.webinarAccessRate ?? 0}
              />
              <MiniProgress
                label="Candidate Rate"
                value={health?.candidateRate ?? 0}
              />
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Access Snapshot"
              title="Ringkasan bonus & entitlement"
              description="Membantu owner melihat nilai aset database, bukan hanya siswa aktif."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Free Ebook
                  </p>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {overview?.totalWithFreeEbook ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Heatmap Access
                  </p>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {overview?.totalWithHeatmapAccess ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    eCourse Access
                  </p>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {overview?.totalWithEcourseAccess ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Webinar Recording Access
                  </p>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {overview?.totalWithWebinarAccess ?? 0}
                  </p>
                </div>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Affiliate Active
                  </p>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {overview?.totalAffiliateActive ?? 0}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-3">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Distribution"
              title="By Program"
              description="Komposisi member per program."
            />
            <PremiumCardBody className="space-y-3">
              {(distributions?.byProgram ?? []).length ? (
                distributions?.byProgram.map((row) => (
                  <div
                    key={row.program}
                    className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-[var(--brand-primary-strong)]" />
                        <p className="text-sm font-medium text-[var(--foreground)]">
                          {row.program}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {row.total}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada data program.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Distribution"
              title="By Billing Period"
              description="Komposisi periode SPP."
            />
            <PremiumCardBody className="space-y-3">
              {(distributions?.byBillingPeriod ?? []).length ? (
                distributions?.byBillingPeriod.map((row) => (
                  <div
                    key={row.billingPeriod}
                    className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[var(--foreground)]">
                        {row.billingPeriod}
                      </p>
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {row.total}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada data billing period.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Distribution"
              title="By Member Status"
              description="Komposisi status member."
            />
            <PremiumCardBody className="space-y-3">
              {(distributions?.byMemberStatus ?? []).length ? (
                distributions?.byMemberStatus.map((row) => (
                  <div
                    key={row.status}
                    className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <StatusPill value={row.status} />
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {row.total}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada data member status.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          <WatchlistCard
            title="Activation Candidates"
            description="Peserta yang sudah dekat ke aktivasi final."
            items={watchlists?.activationCandidates ?? []}
            emptyText="Belum ada activation candidate."
          >
            {(watchlists?.activationCandidates ?? []).map((item) => (
              <div
                key={item.studentId}
                className="rounded-[18px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {item.fullName}
                  </p>
                  <StatusPill value={item.program} />
                  <StatusPill value={item.billingPeriod} />
                </div>
                <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                  {item.studentId}
                  {item.className ? ` • ${item.className}` : ""}
                </p>
                <div className="mt-3 grid gap-2 text-[12px] text-[var(--muted-foreground)]">
                  <div className="flex items-center justify-between gap-3">
                    <span>Initial Payment</span>
                    <span className="font-medium text-[var(--foreground)]">
                      {item.initialPaymentStatus || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Billing Status</span>
                    <span className="font-medium text-[var(--foreground)]">
                      {item.billingStatus || "-"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </WatchlistCard>

          <WatchlistCard
            title="Inactive but Affiliate Ready"
            description="Nonaktif tapi masih layak dipelihara sebagai affiliate."
            items={watchlists?.inactiveButAffiliateReady ?? []}
            emptyText="Belum ada member inactive yang siap affiliate."
          >
            {(watchlists?.inactiveButAffiliateReady ?? []).map((item) => (
              <div
                key={item.studentId}
                className="rounded-[18px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {item.fullName}
                  </p>
                  <StatusPill value={item.program} />
                  <StatusPill value={item.affiliateStatus} />
                </div>
                <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                  {item.studentId}
                  {item.className ? ` • ${item.className}` : ""}
                </p>
              </div>
            ))}
          </WatchlistCard>

          <WatchlistCard
            title="Active Without Heatmap"
            description="Peserta aktif tapi akses heatmap belum terbuka."
            items={watchlists?.activeWithoutHeatmap ?? []}
            emptyText="Semua active member sudah punya heatmap."
          >
            {(watchlists?.activeWithoutHeatmap ?? []).map((item) => (
              <div
                key={item.studentId}
                className="rounded-[18px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {item.fullName}
                  </p>
                  <StatusPill value={item.program} />
                </div>
                <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                  {item.studentId}
                  {item.className ? ` • ${item.className}` : ""}
                </p>
              </div>
            ))}
          </WatchlistCard>

          <WatchlistCard
            title="Active Without eCourse"
            description="Peserta aktif tapi bonus eCourse belum aktif."
            items={watchlists?.activeWithoutEcourse ?? []}
            emptyText="Semua active member sudah punya eCourse."
          >
            {(watchlists?.activeWithoutEcourse ?? []).map((item) => (
              <div
                key={item.studentId}
                className="rounded-[18px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {item.fullName}
                  </p>
                  <StatusPill value={item.program} />
                </div>
                <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                  {item.studentId}
                  {item.className ? ` • ${item.className}` : ""}
                </p>
              </div>
            ))}
          </WatchlistCard>
        </div>

        <WatchlistCard
          title="Billing Needs Attention"
          description="Member dengan status billing kosong, unpaid, pending, overdue, atau unknown."
          items={watchlists?.unpaidOrUnknownBilling ?? []}
          emptyText="Tidak ada billing yang perlu perhatian."
        >
          {(watchlists?.unpaidOrUnknownBilling ?? []).map((item) => (
            <div
              key={item.studentId}
              className="rounded-[18px] border border-[var(--border)] bg-white p-4"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {item.fullName}
                    </p>
                    <StatusPill value={item.program} />
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                    {item.studentId}
                    {item.className ? ` • ${item.className}` : ""}
                  </p>
                </div>

                <div className="grid gap-2 rounded-[16px] bg-[var(--muted)] p-3 text-[12px] text-[var(--muted-foreground)] lg:min-w-[260px]">
                  <div className="flex items-center justify-between gap-3">
                    <span>Billing Status</span>
                    <span className="font-medium text-[var(--foreground)]">
                      {item.billingStatus || "-"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>Next Due</span>
                    <span className="font-medium text-[var(--foreground)]">
                      {item.nextDueDate || "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </WatchlistCard>
      </div>
    </DashboardShell>
  );
}