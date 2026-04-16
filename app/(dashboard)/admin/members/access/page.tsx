"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";

type MemberStatus =
  | "active"
  | "active_candidate"
  | "inactive"
  | "alumni"
  | "lead"
  | "paused"
  | "archived";

type AccessTier =
  | "basic"
  | "candidate"
  | "active"
  | "premium"
  | "internal";

type BillingPeriod =
  | "monthly"
  | "quarterly"
  | "semester"
  | "yearly"
  | "unknown";

type ProgramCode =
  | "RQA"
  | "LITE"
  | "TNO"
  | "OSHA"
  | "UNKNOWN";

type AccessHealth = "healthy" | "needs_review" | "expired" | "candidate";

type MemberAccessItem = {
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  memberStatus: MemberStatus;
  accessTier: AccessTier;
  activeProgram: ProgramCode;
  billingPeriod: BillingPeriod;
  affiliateStatus: string;
  billingStatus: string;
  initialPaymentStatus: string;
  accessStartAt?: string | null;
  accessEndAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  accessHealth: AccessHealth;
  accessNotes: string[];
};

type AccessResponse = {
  ok?: boolean;
  items?: MemberAccessItem[];
  summary?: {
    totalMembers: number;
    totalActive: number;
    totalInactive: number;
    totalCandidate: number;
    totalPaused: number;
    totalExpired: number;
    totalNeedsReview: number;
    byTier: {
      basic: number;
      candidate: number;
      active: number;
      premium: number;
      internal: number;
    };
  };
  message?: string;
};

export default function AdminMemberAccessPage() {
  const [items, setItems] = useState<MemberAccessItem[]>([]);
  const [summary, setSummary] = useState<AccessResponse["summary"] | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<MemberStatus>("active");
  const [bulkTier, setBulkTier] = useState<AccessTier>("active");
  const [bulkBilling, setBulkBilling] = useState<BillingPeriod>("monthly");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/members/access", {
        cache: "no-store",
      });

      const json = (await response.json()) as AccessResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat member access");
      }

      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
      setSelectedIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat member access");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return items.filter((item) => {
      const keywordMatch =
        !keyword ||
        item.fullName.toLowerCase().includes(keyword) ||
        item.studentId.toLowerCase().includes(keyword) ||
        item.className.toLowerCase().includes(keyword) ||
        item.email.toLowerCase().includes(keyword) ||
        item.phone.toLowerCase().includes(keyword) ||
        item.activeProgram.toLowerCase().includes(keyword);

      const statusMatch =
        statusFilter === "ALL" || item.memberStatus === statusFilter;

      return keywordMatch && statusMatch;
    });
  }, [items, search, statusFilter]);

  function toggleSelection(studentId: string) {
    setSelectedIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId],
    );
  }

  function selectAllFiltered() {
    setSelectedIds(filteredItems.map((item) => item.studentId));
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  async function saveUpdates(
    studentIds: string[],
    updates: {
      memberStatus?: MemberStatus;
      accessTier?: AccessTier;
      billingPeriod?: BillingPeriod;
      activeProgram?: ProgramCode;
      accessEndAt?: string | null;
    },
  ) {
    try {
      if (!studentIds.length) return;

      setIsSaving(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/members/access", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentIds,
          updates,
          actorName: "admin-panel",
        }),
      });

      const json = (await response.json()) as AccessResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal update member access");
      }

      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
      setSelectedIds([]);
      setSuccessMessage(json.message || "Member access berhasil diupdate.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal update member access");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Access"
          subtitle="Memuat status akses inti seluruh member."
        />
        <LoadingState title="Memuat member access" />
      </DashboardShell>
    );
  }

  if (error && !items.length) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Access"
          subtitle="Status akses inti seluruh member."
        />
        <ErrorState
          title="Gagal memuat member access"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Member Access"
        subtitle="Kontrol status active, candidate, inactive, tier akses, dan periode billing member."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Core Access Layer
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Member access adalah inti status hidup-matinya member
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Halaman ini dipakai admin untuk rapikan status inti member
                sebelum bonus entitlement dan sebelum import data besar.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Link href="/admin/members">
                <Button variant="secondary">Members</Button>
              </Link>
              <Link href="/admin/members/entitlements">
                <Button variant="secondary">Entitlements</Button>
              </Link>
            </div>
          </div>
        </div>

        {successMessage ? (
          <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </div>
        ) : null}

        {error ? (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <KpiCard
            title="Active"
            value={`${summary?.totalActive ?? 0}`}
            helper="Member aktif"
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Candidate"
            value={`${summary?.totalCandidate ?? 0}`}
            helper="Belum final active"
            icon={<Users className="h-5 w-5" />}
            tone="warning"
          />
          <KpiCard
            title="Inactive"
            value={`${summary?.totalInactive ?? 0}`}
            helper="Tidak aktif"
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            title="Expired"
            value={`${summary?.totalExpired ?? 0}`}
            helper="Access end lewat"
            icon={<Clock3 className="h-5 w-5" />}
          />
          <KpiCard
            title="Needs Review"
            value={`${summary?.totalNeedsReview ?? 0}`}
            helper="Perlu dirapikan"
            icon={<ShieldCheck className="h-5 w-5" />}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Filter"
              title="Cari member access"
              description="Pisahkan active, candidate, inactive, dan expired."
            />
            <PremiumCardBody className="space-y-3">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, student ID, class, email, phone, program"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
              >
                <option value="ALL">Semua Status</option>
                <option value="active">Active</option>
                <option value="active_candidate">Active Candidate</option>
                <option value="inactive">Inactive</option>
                <option value="paused">Paused</option>
                <option value="alumni">Alumni</option>
                <option value="lead">Lead</option>
                <option value="archived">Archived</option>
              </select>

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
              eyebrow="Bulk Edit"
              title="Rapikan access massal"
              description="Pakai untuk normalisasi status inti sebelum upload besar."
            />
            <PremiumCardBody className="space-y-3">
              <div className="grid gap-3 md:grid-cols-3">
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as MemberStatus)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="active">active</option>
                  <option value="active_candidate">active_candidate</option>
                  <option value="inactive">inactive</option>
                  <option value="paused">paused</option>
                  <option value="alumni">alumni</option>
                  <option value="lead">lead</option>
                  <option value="archived">archived</option>
                </select>

                <select
                  value={bulkTier}
                  onChange={(e) => setBulkTier(e.target.value as AccessTier)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="basic">basic</option>
                  <option value="candidate">candidate</option>
                  <option value="active">active</option>
                  <option value="premium">premium</option>
                  <option value="internal">internal</option>
                </select>

                <select
                  value={bulkBilling}
                  onChange={(e) => setBulkBilling(e.target.value as BillingPeriod)}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="monthly">monthly</option>
                  <option value="quarterly">quarterly</option>
                  <option value="semester">semester</option>
                  <option value="yearly">yearly</option>
                  <option value="unknown">unknown</option>
                </select>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  variant="secondary"
                  onClick={selectAllFiltered}
                  disabled={!filteredItems.length || isSaving}
                >
                  Pilih Semua Filter
                </Button>

                <Button
                  variant="secondary"
                  onClick={clearSelection}
                  disabled={!selectedIds.length || isSaving}
                >
                  Reset Pilihan
                </Button>

                <Button
                  onClick={() =>
                    void saveUpdates(selectedIds, {
                      memberStatus: bulkStatus,
                      accessTier: bulkTier,
                      billingPeriod: bulkBilling,
                    })
                  }
                  disabled={!selectedIds.length || isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  Apply Bulk Edit
                </Button>
              </div>

              <div className="rounded-[18px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                Terpilih{" "}
                <span className="font-semibold text-[var(--foreground)]">
                  {selectedIds.length}
                </span>{" "}
                member.
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Access Table"
            title="Daftar member access"
            description="Kelola status inti member sebelum entitlement dan upsell."
            action={
              isSaving ? (
                <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary-strong)]" />
              ) : null
            }
          />
          <PremiumCardBody className="space-y-3">
            {filteredItems.length ? (
              filteredItems.slice(0, 200).map((item) => {
                const checked = selectedIds.includes(item.studentId);

                return (
                  <div
                    key={item.studentId}
                    className="rounded-[20px] border border-[var(--border)] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-[15px] font-semibold text-[var(--foreground)]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelection(item.studentId)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                            {item.fullName}
                          </label>
                          <StatusPill value={item.memberStatus} />
                          <StatusPill value={item.activeProgram} />
                          <StatusPill value={item.accessTier} />
                          <StatusPill value={item.accessHealth} />
                        </div>

                        <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                          {item.studentId}
                          {item.className ? ` • ${item.className}` : ""}
                          {item.city ? ` • ${item.city}` : ""}
                          {item.email ? ` • ${item.email}` : ""}
                          {item.phone ? ` • ${item.phone}` : ""}
                        </p>

                        <div className="mt-3 space-y-2">
                          {item.accessNotes.map((note) => (
                            <div
                              key={`${item.studentId}-${note}`}
                              className={
                                note === "Akses terlihat rapi."
                                  ? "rounded-[14px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700"
                                  : "rounded-[14px] border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-700"
                              }
                            >
                              {note}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="grid gap-2 rounded-[18px] bg-[var(--muted)] p-3 text-[12px] text-[var(--muted-foreground)] xl:min-w-[340px]">
                        <div className="flex items-center justify-between gap-3">
                          <span>Billing</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.billingStatus || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Initial Payment</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.initialPaymentStatus || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Billing Period</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.billingPeriod}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Access End</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.accessEndAt || "-"}
                          </span>
                        </div>

                        <div className="mt-2 grid gap-2">
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  memberStatus: "active",
                                  accessTier:
                                    item.activeProgram === "RQA" ||
                                    item.activeProgram === "OSHA"
                                      ? "premium"
                                      : "active",
                                })
                              }
                              disabled={isSaving}
                            >
                              Active
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  memberStatus: "inactive",
                                  accessTier: "basic",
                                })
                              }
                              disabled={isSaving}
                            >
                              Inactive
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  memberStatus: "active_candidate",
                                  accessTier: "candidate",
                                })
                              }
                              disabled={isSaving}
                            >
                              Candidate
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  memberStatus: "paused",
                                })
                              }
                              disabled={isSaving}
                            >
                              Pause
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  billingPeriod: "monthly",
                                })
                              }
                              disabled={isSaving}
                            >
                              Monthly
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  accessEndAt: null,
                                })
                              }
                              disabled={isSaving}
                            >
                              Clear End
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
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