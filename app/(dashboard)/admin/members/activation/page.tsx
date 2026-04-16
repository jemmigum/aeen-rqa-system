"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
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
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";
import type { AccessTier, BillingPeriod, ProgramCode } from "@/types/member";

type ActivationItem = {
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  memberStatus: string;
  accessTier: string;
  program: ProgramCode;
  billingPeriod: BillingPeriod;
  billingStatus: string;
  initialPaymentStatus: string;
  nextDueDate: string;
  ebookFree: boolean;
  ecourseAccess: boolean;
  heatmapAccess: boolean;
  hafalanHistoryAccess: boolean;
  webinarRecordingAccess: boolean;
  affiliateAccess: boolean;
  tahfizhLatest: string;
  tahfizhNextTarget: string;
  registrationDate: string;
  paymentDate: string;
  activationPriority: "high" | "medium" | "low";
  activationReason: string;
  activationRecommended: boolean;
};

type ActivationApiResponse = {
  ok?: boolean;
  summary?: {
    totalMembers: number;
    totalActive: number;
    totalCandidates: number;
    totalInactive: number;
    totalReadyToActivate: number;
    totalMissingPaymentSignal: number;
  };
  items?: ActivationItem[];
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

export default function AdminMembersActivationPage() {
  const [items, setItems] = useState<ActivationItem[]>([]);
  const [summary, setSummary] = useState<ActivationApiResponse["summary"] | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [programFilter, setProgramFilter] = useState("ALL");
  const [activatingId, setActivatingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [flashMessage, setFlashMessage] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");
      setFlashMessage("");

      const response = await fetch("/api/admin/members/activation", {
        cache: "no-store",
      });

      const json = (await response.json()) as ActivationApiResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat activation workspace");
      }

      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat activation workspace",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function activateMember(item: ActivationItem) {
    try {
      setActivatingId(item.studentId);
      setFlashMessage("");
      setError("");

      const response = await fetch("/api/admin/members/activation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentId: item.studentId,
          makeActive: true,
          accessTier: "active" as AccessTier,
          activeProgram: item.program,
          billingPeriod: item.billingPeriod,
          openEcourse: true,
          openHeatmap: true,
          openHafalanHistory: true,
          openWebinarRecording: item.webinarRecordingAccess,
          openAffiliate: true,
        }),
      });

      const json = (await response.json()) as { ok?: boolean; message?: string };

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal mengaktivasi member");
      }

      setFlashMessage(json.message || "Member berhasil diaktivasi.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengaktivasi member",
      );
    } finally {
      setActivatingId("");
    }
  }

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

      const matchStatus =
        statusFilter === "ALL" || item.memberStatus === statusFilter;

      const matchPriority =
        priorityFilter === "ALL" || item.activationPriority === priorityFilter;

      const matchProgram =
        programFilter === "ALL" || item.program === programFilter;

      return matchKeyword && matchStatus && matchPriority && matchProgram;
    });
  }, [items, priorityFilter, programFilter, search, statusFilter]);

  const programOptions = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.program)));
    return ["ALL", ...unique];
  }, [items]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Activation"
          subtitle="Memuat workspace aktivasi member."
        />
        <LoadingState title="Memuat activation workspace" />
      </DashboardShell>
    );
  }

  if (error && !items.length) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Activation"
          subtitle="Workspace aktivasi member candidate ke active."
        />
        <ErrorState
          title="Gagal memuat activation workspace"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Member Activation"
        subtitle="Ubah candidate menjadi active dengan kontrol program, billing period, dan entitlement utama."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <Sparkles className="h-3.5 w-3.5" />
                Activation Workspace
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Rapikan aktivasi tanpa lompat ke sistem yang terlalu kompleks
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Halaman ini fokus pada yang paling penting dulu: siapa yang
                layak diaktifkan, sinyal pembayaran awalnya seperti apa, dan
                apakah entitlement inti sudah siap dibuka.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        {flashMessage ? (
          <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {flashMessage}
          </div>
        ) : null}

        {error ? (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Candidates"
            value={`${summary?.totalCandidates ?? 0}`}
            helper="Member status active_candidate"
            icon={<Users className="h-5 w-5" />}
            tone="warning"
          />
          <KpiCard
            title="Ready To Activate"
            value={`${summary?.totalReadyToActivate ?? 0}`}
            helper="Ada sinyal siap diproses"
            icon={<UserCheck className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Still Inactive"
            value={`${summary?.totalInactive ?? 0}`}
            helper="Butuh review manual"
            icon={<ShieldCheck className="h-5 w-5" />}
          />
          <KpiCard
            title="Missing Payment Signal"
            value={`${summary?.totalMissingPaymentSignal ?? 0}`}
            helper="Initial payment belum rapi"
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="warning"
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Filters"
              title="Saring calon aktivasi"
              description="Fokuskan admin ke kandidat terbaik terlebih dahulu."
            />
            <PremiumCardBody className="space-y-3">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, student ID, email, phone, class"
              />

              <div className="grid gap-3 md:grid-cols-3">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="active_candidate">Active Candidate</option>
                  <option value="inactive">Inactive</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="ALL">Semua Prioritas</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>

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
              </div>

              <div className="rounded-[18px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                Hasil filter:{" "}
                <span className="font-semibold text-[var(--foreground)]">
                  {filteredItems.length}
                </span>{" "}
                member.
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="How To Use"
              title="Alur kerja admin"
              description="Biar operasional cepat dan tidak bingung."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  1. Prioritaskan High
                </p>
                <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Aktivasi kandidat dengan sinyal pembayaran awal dan data program
                  yang paling lengkap.
                </p>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  2. Pastikan program & billing period benar
                </p>
                <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Hal ini penting agar member area aktif sesuai paket dan periode
                  SPP nyata.
                </p>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  3. Buka entitlement inti
                </p>
                <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Saat diaktivasi dari halaman ini, sistem akan membuka eCourse,
                  heatmap, history hafalan, dan affiliate secara default.
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Candidate Queue"
            title="Daftar calon aktivasi"
            description="Gunakan sebagai meja kerja admin harian."
            action={
              activatingId ? (
                <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary-strong)]" />
              ) : null
            }
          />
          <PremiumCardBody className="space-y-3">
            {filteredItems.length ? (
              filteredItems.slice(0, 150).map((item) => (
                <div
                  key={item.studentId}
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
                        <StatusPill value={item.activationPriority} />
                      </div>

                      <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                        {item.studentId}
                        {item.className ? ` • ${item.className}` : ""}
                        {item.city ? ` • ${item.city}` : ""}
                        {item.email ? ` • ${item.email}` : ""}
                        {item.phone ? ` • ${item.phone}` : ""}
                      </p>

                      <p className="mt-3 rounded-[16px] bg-[var(--muted)] px-3 py-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                        {item.activationReason}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <EntitlementDot active={item.ebookFree} label="Free Ebook" />
                        <EntitlementDot active={item.ecourseAccess} label="eCourse" />
                        <EntitlementDot
                          active={item.heatmapAccess}
                          label="Heatmap"
                        />
                        <EntitlementDot
                          active={item.hafalanHistoryAccess}
                          label="History Hafalan"
                        />
                        <EntitlementDot
                          active={item.affiliateAccess}
                          label="Affiliate"
                        />
                        <EntitlementDot
                          active={item.webinarRecordingAccess}
                          label="Rekaman"
                        />
                      </div>
                    </div>

                    <div className="xl:min-w-[340px]">
                      <div className="grid gap-2 rounded-[18px] bg-[var(--muted)] p-3 text-[12px] text-[var(--muted-foreground)]">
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
                        <div className="flex items-center justify-between gap-3">
                          <span>Next Due</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.nextDueDate || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Tahfizh Latest</span>
                          <span className="max-w-[180px] truncate font-medium text-[var(--foreground)]">
                            {item.tahfizhLatest || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Next Target</span>
                          <span className="max-w-[180px] truncate font-medium text-[var(--foreground)]">
                            {item.tahfizhNextTarget || "-"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <Button
                          className="flex-1"
                          onClick={() => void activateMember(item)}
                          disabled={
                            activatingId === item.studentId ||
                            item.program === "UNKNOWN" ||
                            item.billingPeriod === "unknown"
                          }
                        >
                          {activatingId === item.studentId ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Mengaktifkan...
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-4 w-4" />
                              Aktifkan
                            </>
                          )}
                        </Button>
                      </div>

                      {(item.program === "UNKNOWN" ||
                        item.billingPeriod === "unknown") ? (
                        <p className="mt-2 text-[11px] leading-5 text-amber-600">
                          Aktivasi otomatis ditahan karena program atau billing
                          period masih unknown.
                        </p>
                      ) : null}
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