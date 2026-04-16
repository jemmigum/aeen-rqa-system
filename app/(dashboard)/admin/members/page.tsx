"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Gift,
  Loader2,
  RefreshCcw,
  ShieldCheck,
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";
import type { MemberListItem, MemberListSummary } from "@/types/member";

type MemberApiResponse = {
  ok?: boolean;
  items?: MemberListItem[];
  summary?: MemberListSummary;
  message?: string;
};

function EntitlementDot({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  return (
    <div
      className={
        active
          ? "inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700"
          : "inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-500"
      }
    >
      <span
        className={
          active
            ? "h-1.5 w-1.5 rounded-full bg-emerald-500"
            : "h-1.5 w-1.5 rounded-full bg-slate-300"
        }
      />
      {label}
    </div>
  );
}

export default function AdminMembersPage() {
  const [items, setItems] = useState<MemberListItem[]>([]);
  const [summary, setSummary] = useState<MemberListSummary | null>(null);
  const [search, setSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMembers() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/members", {
        cache: "no-store",
      });

      const json = (await response.json()) as MemberApiResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat members");
      }

      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat members");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadMembers();
  }, []);

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.fullName.toLowerCase().includes(keyword) ||
        item.studentId.toLowerCase().includes(keyword) ||
        item.email.toLowerCase().includes(keyword) ||
        item.phone.toLowerCase().includes(keyword) ||
        item.className.toLowerCase().includes(keyword);

      const matchProgram =
        programFilter === "ALL" || item.program === programFilter;

      const matchStatus =
        statusFilter === "ALL" || item.memberStatus === statusFilter;

      return matchKeyword && matchProgram && matchStatus;
    });
  }, [items, programFilter, search, statusFilter]);

  const programOptions = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.program)));
    return ["ALL", ...unique];
  }, [items]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Members"
          subtitle="Memuat member area basic vs active."
        />
        <LoadingState title="Memuat members" />
      </DashboardShell>
    );
  }

  if (error && !items.length) {
    return (
      <DashboardShell>
        <Topbar
          title="Members"
          subtitle="Member area basic vs active."
        />
        <ErrorState
          title="Gagal memuat members"
          description={error}
          onAction={() => void loadMembers()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Members"
        subtitle="Kelola member basic, peserta aktif, entitlement bonus, dan kesiapan reaktivasi."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Member Area Foundation
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Semua yang pernah ikut tetap punya member identity
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Member nonaktif tetap bisa dipelihara untuk free ebook,
                reactivation, dan affiliate. Peserta aktif akan dibuka akses
                penuh sesuai program dan periode SPP.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadMembers()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Link href="/admin/members/activation">
                <Button variant="secondary">Activation</Button>
              </Link>
              <Link href="/admin/members/entitlements">
                <Button variant="secondary">Entitlements</Button>
              </Link>
              <Link href="/admin/members/import">
                <Button>Import</Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Members"
            value={`${summary?.totalMembers ?? 0}`}
            helper="Total database member"
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            title="Active Members"
            value={`${summary?.totalActive ?? 0}`}
            helper="Peserta aktif penuh"
            icon={<ShieldCheck className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Active Candidates"
            value={`${summary?.totalCandidate ?? 0}`}
            helper="Perlu aktivasi final"
            icon={<Users className="h-5 w-5" />}
            tone="warning"
          />
          <KpiCard
            title="Free Ebook Access"
            value={`${summary?.totalWithFreeEbook ?? 0}`}
            helper="Member basic masih bisa dipelihara"
            icon={<BookOpen className="h-5 w-5" />}
            tone="success"
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Filters"
              title="Saring database member"
              description="Pisahkan aktif, nonaktif, dan segment reactivation."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
                  <Users className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="space-y-3">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, email, phone, class, student ID"
              />

              <div className="grid gap-3 md:grid-cols-2">
                <select
                  value={programFilter}
                  onChange={(e) => setProgramFilter(e.target.value)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  {programOptions.map((option) => (
                    <option key={option} value={option}>
                      {option === "ALL" ? "Semua Program" : option}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="active">Active</option>
                  <option value="active_candidate">Active Candidate</option>
                  <option value="inactive">Inactive</option>
                  <option value="alumni">Alumni</option>
                  <option value="lead">Lead</option>
                  <option value="paused">Paused</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="rounded-[20px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                Hasil filter: <span className="font-semibold text-[var(--foreground)]">
                  {filteredItems.length}
                </span>{" "}
                member.
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Program Mix"
              title="Komposisi member per program"
              description="Dipakai untuk melihat potensi reactivation dan active conversion."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
                  <Gift className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="space-y-3">
              {(summary?.byProgram ?? []).length ? (
                summary?.byProgram.map((row) => (
                  <div
                    key={row.program}
                    className="rounded-[18px] border border-[var(--border)] bg-white px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[var(--foreground)]">
                        {row.program}
                      </p>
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
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Member Table"
            title="Daftar member"
            description="Fokus awal: melihat siapa aktif, siapa masih basic, dan siapa layak diaktifkan ulang."
            action={
              isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary-strong)]" />
              ) : null
            }
          />
          <PremiumCardBody className="space-y-3">
            {filteredItems.length ? (
              filteredItems.slice(0, 150).map((item) => (
                <div
                  key={item.id}
                  className="rounded-[20px] border border-[var(--border)] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-semibold text-[var(--foreground)]">
                          {item.fullName}
                        </p>
                        <StatusPill value={item.memberStatus} />
                        <StatusPill value={item.program} />
                        <StatusPill value={item.billingPeriod} />
                      </div>

                      <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                        {item.studentId}
                        {item.className ? ` • ${item.className}` : ""}
                        {item.city ? ` • ${item.city}` : ""}
                        {item.email ? ` • ${item.email}` : ""}
                        {item.phone ? ` • ${item.phone}` : ""}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <EntitlementDot active={item.ebookFree} label="Free Ebook" />
                        <EntitlementDot active={item.ecourseAccess} label="eCourse" />
                        <EntitlementDot
                          active={item.hafalanHistoryAccess}
                          label="History Hafalan"
                        />
                        <EntitlementDot active={item.heatmapAccess} label="Heatmap" />
                        <EntitlementDot active={item.affiliateAccess} label="Affiliate" />
                        <EntitlementDot
                          active={item.webinarRecordingAccess}
                          label="Rekaman"
                        />
                      </div>
                    </div>

                    <div className="grid gap-2 rounded-[18px] bg-[var(--muted)] p-3 text-[12px] text-[var(--muted-foreground)] xl:min-w-[300px]">
                      <div className="flex items-center justify-between gap-3">
                        <span>Billing</span>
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
                      <div className="flex items-center justify-between gap-3">
                        <span>Initial Payment</span>
                        <span className="font-medium text-[var(--foreground)]">
                          {item.initialPaymentStatus || "-"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Attendance</span>
                        <span className="font-medium text-[var(--foreground)]">
                          {item.attendanceAttended} hadir / {item.attendanceNoShow} no show
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Remaining</span>
                        <span className="font-medium text-[var(--foreground)]">
                          {item.attendanceRemaining}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Tahfizh Latest</span>
                        <span className="max-w-[180px] truncate font-medium text-[var(--foreground)]">
                          {item.tahfizhLatest || "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                Tidak ada member yang cocok dengan filter.
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}