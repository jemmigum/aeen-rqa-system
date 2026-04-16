"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Gift,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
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

type EntitlementHealth =
  | "healthy"
  | "needs_upgrade"
  | "access_leak"
  | "review";

type EntitlementItem = {
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  memberStatus: string;
  accessTier: string;
  program: string;
  billingPeriod: string;
  billingStatus: string;
  initialPaymentStatus: string;
  affiliateStatus: string;
  entitlementHealth: EntitlementHealth;
  mismatchReasons: string[];
  ebookFree: boolean;
  ecourseAccess: boolean;
  hafalanHistoryAccess: boolean;
  heatmapAccess: boolean;
  affiliateAccess: boolean;
  webinarRecordingAccess: boolean;
  updatedAt?: string;
};

type EntitlementSummary = {
  totalMembers: number;
  totalHealthy: number;
  totalNeedsUpgrade: number;
  totalAccessLeak: number;
  totalReview: number;
  totalWithEbook: number;
  totalWithEcourse: number;
  totalWithHeatmap: number;
  totalWithAffiliate: number;
  totalWithWebinar: number;
};

type EntitlementResponse = {
  ok?: boolean;
  items?: EntitlementItem[];
  summary?: EntitlementSummary;
  message?: string;
};

type EditableEntitlementField =
  | "ebookFree"
  | "ecourseAccess"
  | "hafalanHistoryAccess"
  | "heatmapAccess"
  | "affiliateAccess"
  | "webinarRecordingAccess";

const entitlementFields: Array<{
  key: EditableEntitlementField;
  label: string;
}> = [
  { key: "ebookFree", label: "Free Ebook" },
  { key: "ecourseAccess", label: "eCourse" },
  { key: "hafalanHistoryAccess", label: "History Hafalan" },
  { key: "heatmapAccess", label: "Heatmap" },
  { key: "affiliateAccess", label: "Affiliate" },
  { key: "webinarRecordingAccess", label: "Rekaman Webinar" },
];

function EntitlementPill({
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

export default function AdminMemberEntitlementsPage() {
  const [items, setItems] = useState<EntitlementItem[]>([]);
  const [summary, setSummary] = useState<EntitlementSummary | null>(null);
  const [search, setSearch] = useState("");
  const [healthFilter, setHealthFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkField, setBulkField] = useState<EditableEntitlementField>("ebookFree");
  const [bulkValue, setBulkValue] = useState<"true" | "false">("true");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/members/entitlements", {
        cache: "no-store",
      });

      const json = (await response.json()) as EntitlementResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat entitlements");
      }

      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
      setSelectedIds([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat entitlements",
      );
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
        item.program.toLowerCase().includes(keyword);

      const healthMatch =
        healthFilter === "ALL" || item.entitlementHealth === healthFilter;

      return keywordMatch && healthMatch;
    });
  }, [items, search, healthFilter]);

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
    updates: Partial<Record<EditableEntitlementField, boolean>>,
  ) {
    try {
      if (!studentIds.length) return;

      setIsSaving(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/members/entitlements", {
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

      const json = (await response.json()) as EntitlementResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal update entitlements");
      }

      setItems(json.items ?? []);
      setSummary(json.summary ?? null);
      setSelectedIds([]);
      setSuccessMessage(json.message || "Entitlements berhasil diupdate.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal update entitlements",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Entitlements"
          subtitle="Memuat akses bonus, mismatch, dan health entitlement."
        />
        <LoadingState title="Memuat entitlements" />
      </DashboardShell>
    );
  }

  if (error && !items.length) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Entitlements"
          subtitle="Akses bonus, mismatch, dan health entitlement."
        />
        <ErrorState
          title="Gagal memuat entitlements"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Member Entitlements"
        subtitle="Kontrol siapa dapat bonus apa, siapa kurang akses, dan siapa kebuka terlalu banyak."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <Sparkles className="h-3.5 w-3.5" />
                Revenue Control Layer
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Entitlement harus rapi sebelum upload 2.500 data berikutnya
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Halaman ini membantu admin memastikan member aktif tidak kurang
                benefit, dan member nonaktif tidak kebuka akses premium terlalu
                luas.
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
              <Link href="/admin/members/activation">
                <Button variant="secondary">Activation</Button>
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
            title="Healthy"
            value={`${summary?.totalHealthy ?? 0}`}
            helper="Sudah sesuai"
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Needs Upgrade"
            value={`${summary?.totalNeedsUpgrade ?? 0}`}
            helper="Kurang akses penting"
            icon={<Gift className="h-5 w-5" />}
            tone="warning"
          />
          <KpiCard
            title="Access Leak"
            value={`${summary?.totalAccessLeak ?? 0}`}
            helper="Akses terlalu longgar"
            icon={<ShieldCheck className="h-5 w-5" />}
          />
          <KpiCard
            title="With Heatmap"
            value={`${summary?.totalWithHeatmap ?? 0}`}
            helper="Akses premium map"
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            title="With Webinar"
            value={`${summary?.totalWithWebinar ?? 0}`}
            helper="Akses rekaman"
            icon={<Video className="h-5 w-5" />}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Filter"
              title="Cari mismatch entitlement"
              description="Fokus ke needs upgrade dan access leak sebelum import besar."
            />
            <PremiumCardBody className="space-y-3">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, student ID, class, email, phone, program"
              />

              <select
                value={healthFilter}
                onChange={(e) => setHealthFilter(e.target.value)}
                className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
              >
                <option value="ALL">Semua Health</option>
                <option value="healthy">Healthy</option>
                <option value="needs_upgrade">Needs Upgrade</option>
                <option value="access_leak">Access Leak</option>
                <option value="review">Review</option>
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
              title="Ubah entitlement sekaligus"
              description="Pakai untuk rapikan data massal sebelum upload lanjutan."
            />
            <PremiumCardBody className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <select
                  value={bulkField}
                  onChange={(e) =>
                    setBulkField(e.target.value as EditableEntitlementField)
                  }
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  {entitlementFields.map((field) => (
                    <option key={field.key} value={field.key}>
                      {field.label}
                    </option>
                  ))}
                </select>

                <select
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value as "true" | "false")}
                  className="h-11 rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm text-[var(--foreground)] outline-none"
                >
                  <option value="true">Set ON</option>
                  <option value="false">Set OFF</option>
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
                      [bulkField]: bulkValue === "true",
                    })
                  }
                  disabled={!selectedIds.length || isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Gift className="h-4 w-4" />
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
            eyebrow="Entitlement Table"
            title="Daftar entitlement member"
            description="Lihat siapa yang sehat, siapa yang kurang benefit, dan siapa yang bocor akses."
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
                          <StatusPill value={item.program} />
                          <StatusPill value={item.entitlementHealth} />
                        </div>

                        <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                          {item.studentId}
                          {item.className ? ` • ${item.className}` : ""}
                          {item.city ? ` • ${item.city}` : ""}
                          {item.email ? ` • ${item.email}` : ""}
                          {item.phone ? ` • ${item.phone}` : ""}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <EntitlementPill active={item.ebookFree} label="Free Ebook" />
                          <EntitlementPill active={item.ecourseAccess} label="eCourse" />
                          <EntitlementPill
                            active={item.hafalanHistoryAccess}
                            label="History Hafalan"
                          />
                          <EntitlementPill active={item.heatmapAccess} label="Heatmap" />
                          <EntitlementPill active={item.affiliateAccess} label="Affiliate" />
                          <EntitlementPill
                            active={item.webinarRecordingAccess}
                            label="Rekaman"
                          />
                        </div>

                        {item.mismatchReasons.length ? (
                          <div className="mt-3 space-y-2">
                            {item.mismatchReasons.map((reason) => (
                              <div
                                key={`${item.studentId}-${reason}`}
                                className="rounded-[14px] border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-700"
                              >
                                {reason}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mt-3 rounded-[14px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">
                            Entitlement sudah sehat.
                          </div>
                        )}
                      </div>

                      <div className="grid gap-2 rounded-[18px] bg-[var(--muted)] p-3 text-[12px] text-[var(--muted-foreground)] xl:min-w-[320px]">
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
                          <span>Affiliate Status</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.affiliateStatus || "-"}
                          </span>
                        </div>

                        <div className="mt-2 grid gap-2">
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  ebookFree: !item.ebookFree,
                                })
                              }
                              disabled={isSaving}
                            >
                              <BookOpen className="h-4 w-4" />
                              Ebook
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  affiliateAccess: !item.affiliateAccess,
                                })
                              }
                              disabled={isSaving}
                            >
                              <Users className="h-4 w-4" />
                              Affiliate
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  ecourseAccess: !item.ecourseAccess,
                                })
                              }
                              disabled={isSaving}
                            >
                              <Gift className="h-4 w-4" />
                              eCourse
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  webinarRecordingAccess: !item.webinarRecordingAccess,
                                })
                              }
                              disabled={isSaving}
                            >
                              <Video className="h-4 w-4" />
                              Rekaman
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  hafalanHistoryAccess: !item.hafalanHistoryAccess,
                                })
                              }
                              disabled={isSaving}
                            >
                              <ShieldCheck className="h-4 w-4" />
                              History
                            </Button>

                            <Button
                              variant="secondary"
                              onClick={() =>
                                void saveUpdates([item.studentId], {
                                  heatmapAccess: !item.heatmapAccess,
                                })
                              }
                              disabled={isSaving}
                            >
                              <Sparkles className="h-4 w-4" />
                              Heatmap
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