"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Loader2,
  RefreshCcw,
  Rocket,
  ShieldCheck,
  Upload,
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

type ImportSourceFile = {
  fileName: string;
  relativePath: string;
  exists: boolean;
  sizeBytes: number;
  sizeLabel: string;
  lastModifiedAt: string | null;
};

type ImportChecklistItem = {
  key: string;
  label: string;
  status: "ready" | "warning" | "missing";
  description: string;
};

type ImportPreviewItem = {
  index: number;
  studentId: string;
  fullName: string;
  className: string;
  city: string;
  email: string;
  phone: string;
  program: string;
  billingPeriod: string;
  memberStatus: string;
  initialPaymentStatus: string;
};

type ImportWorkspaceResponse = {
  ok?: boolean;
  summary?: {
    totalCurrentMembers: number;
    totalActive: number;
    totalInactive: number;
    totalCandidate: number;
    recommendedImportMode: "bootstrap_first" | "safe_append" | "review_first";
    previewSourceCount: number;
  };
  sourceFiles?: ImportSourceFile[];
  checklist?: ImportChecklistItem[];
  fieldMappingGuide?: Array<{
    sourceField: string;
    targetField: string;
    required: boolean;
    notes: string;
  }>;
  currentPreview?: ImportPreviewItem[];
  commands?: {
    previewSheet: string;
    importSheet: string;
    bootstrapMemberArea: string;
    checkFirestore: string;
  };
  warnings?: string[];
  message?: string;
};

function ChecklistTone({ status }: { status: "ready" | "warning" | "missing" }) {
  if (status === "ready") {
    return (
      <div className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
        Ready
      </div>
    );
  }

  if (status === "warning") {
    return (
      <div className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
        Warning
      </div>
    );
  }

  return (
    <div className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700">
      Missing
    </div>
  );
}

export default function AdminMemberImportPage() {
  const [data, setData] = useState<ImportWorkspaceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/members/import", {
        cache: "no-store",
      });

      const json = (await response.json()) as ImportWorkspaceResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat import workspace");
      }

      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat import workspace",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function runWorkspaceCheck(action: "preview" | "check") {
    try {
      setIsChecking(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/admin/members/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      const json = (await response.json()) as { ok?: boolean; message?: string };

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menjalankan workspace check");
      }

      setSuccessMessage(json.message || "Workspace check berhasil.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menjalankan workspace check",
      );
    } finally {
      setIsChecking(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const importModeLabel = useMemo(() => {
    const mode = data?.summary?.recommendedImportMode;

    if (mode === "bootstrap_first") return "Bootstrap First";
    if (mode === "safe_append") return "Safe Append";
    if (mode === "review_first") return "Review First";
    return "-";
  }, [data?.summary?.recommendedImportMode]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Import Workspace"
          subtitle="Memuat kesiapan import data member skala besar."
        />
        <LoadingState title="Memuat import workspace" />
      </DashboardShell>
    );
  }

  if (error && !data) {
    return (
      <DashboardShell>
        <Topbar
          title="Member Import Workspace"
          subtitle="Kesiapan import data member skala besar."
        />
        <ErrorState
          title="Gagal memuat import workspace"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Member Import Workspace"
        subtitle="Panel kontrol sebelum append 2.500 data agar import tidak liar, tidak duplikat, dan tidak merusak alur member."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <Upload className="h-3.5 w-3.5" />
                Import Governance
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Import besar harus aman, bukan sekadar masuk
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Workspace ini dipakai admin untuk memastikan file sumber ada,
                mapping field masuk akal, dan basis data existing sudah siap
                menerima append ribuan data baru.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>

              <Button
                variant="secondary"
                onClick={() => void runWorkspaceCheck("check")}
                disabled={isChecking}
              >
                {isChecking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                Check Workspace
              </Button>

              <Button
                onClick={() => void runWorkspaceCheck("preview")}
                disabled={isChecking}
              >
                {isChecking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Rocket className="h-4 w-4" />
                )}
                Preview Ready
              </Button>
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
            title="Current Members"
            value={`${data?.summary?.totalCurrentMembers ?? 0}`}
            helper="Data saat ini di Firestore"
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            title="Current Active"
            value={`${data?.summary?.totalActive ?? 0}`}
            helper="Member aktif saat ini"
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Current Candidate"
            value={`${data?.summary?.totalCandidate ?? 0}`}
            helper="Perlu finalisasi"
            icon={<Database className="h-5 w-5" />}
            tone="warning"
          />
          <KpiCard
            title="Source Files"
            value={`${data?.summary?.previewSourceCount ?? 0}`}
            helper="File sumber yang ditemukan"
            icon={<FileSpreadsheet className="h-5 w-5" />}
          />
          <KpiCard
            title="Import Mode"
            value={importModeLabel}
            helper="Rekomendasi mode kerja"
            icon={<ShieldCheck className="h-5 w-5" />}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Source Files"
              title="Sumber file import"
              description="Cek apakah file sumber yang mau dipakai benar-benar ada."
            />
            <PremiumCardBody className="space-y-3">
              {(data?.sourceFiles ?? []).length ? (
                data?.sourceFiles?.map((file) => (
                  <div
                    key={file.relativePath}
                    className="rounded-[18px] border border-[var(--border)] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {file.fileName}
                        </p>
                        <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                          {file.relativePath}
                        </p>
                      </div>
                      <StatusPill value={file.exists ? "available" : "missing"} />
                    </div>

                    <div className="mt-3 grid gap-2 text-[12px] text-[var(--muted-foreground)]">
                      <div className="flex items-center justify-between gap-3">
                        <span>Size</span>
                        <span className="font-medium text-[var(--foreground)]">
                          {file.sizeLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span>Last Modified</span>
                        <span className="font-medium text-[var(--foreground)]">
                          {file.lastModifiedAt || "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada source file yang terdeteksi.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Checklist"
              title="Kesiapan import"
              description="Checklist ini wajib aman sebelum append besar."
            />
            <PremiumCardBody className="space-y-3">
              {(data?.checklist ?? []).map((item) => (
                <div
                  key={item.key}
                  className="rounded-[18px] border border-[var(--border)] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {item.label}
                    </p>
                    <ChecklistTone status={item.status} />
                  </div>
                  <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Field Mapping"
            title="Panduan mapping source → target"
            description="Sebelum import besar, semua field penting harus dipahami oleh admin."
          />
          <PremiumCardBody className="space-y-3">
            {(data?.fieldMappingGuide ?? []).map((row) => (
              <div
                key={`${row.sourceField}-${row.targetField}`}
                className="rounded-[18px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {row.sourceField}
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                      → {row.targetField}
                    </p>
                    <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                      {row.notes}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <StatusPill value={row.required ? "required" : "optional"} />
                  </div>
                </div>
              </div>
            ))}
          </PremiumCardBody>
        </PremiumCard>

        <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Current Preview"
              title="Sampel data existing saat ini"
              description="Dipakai untuk membandingkan pola data existing sebelum import append."
            />
            <PremiumCardBody className="space-y-3">
              {(data?.currentPreview ?? []).length ? (
                data?.currentPreview?.map((item) => (
                  <div
                    key={`${item.studentId}-${item.index}`}
                    className="rounded-[18px] border border-[var(--border)] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        {item.fullName}
                      </p>
                      <StatusPill value={item.program} />
                      <StatusPill value={item.memberStatus} />
                      <StatusPill value={item.billingPeriod} />
                    </div>

                    <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                      {item.studentId}
                      {item.className ? ` • ${item.className}` : ""}
                      {item.city ? ` • ${item.city}` : ""}
                      {item.email ? ` • ${item.email}` : ""}
                      {item.phone ? ` • ${item.phone}` : ""}
                    </p>

                    <div className="mt-3 rounded-[14px] bg-[var(--muted)] px-3 py-2 text-[12px] text-[var(--muted-foreground)]">
                      Initial Payment:{" "}
                      <span className="font-medium text-[var(--foreground)]">
                        {item.initialPaymentStatus || "-"}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada preview data existing.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Runbook"
              title="Perintah yang dipakai admin/dev"
              description="Salin perintah ini di terminal VS Code saat siap eksekusi."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
                  Preview Sheet
                </p>
                <code className="mt-2 block rounded-[12px] bg-[var(--muted)] px-3 py-2 text-[12px] text-[var(--foreground)]">
                  {data?.commands?.previewSheet || "-"}
                </code>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
                  Import Sheet
                </p>
                <code className="mt-2 block rounded-[12px] bg-[var(--muted)] px-3 py-2 text-[12px] text-[var(--foreground)]">
                  {data?.commands?.importSheet || "-"}
                </code>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
                  Bootstrap Member Area
                </p>
                <code className="mt-2 block rounded-[12px] bg-[var(--muted)] px-3 py-2 text-[12px] text-[var(--foreground)]">
                  {data?.commands?.bootstrapMemberArea || "-"}
                </code>
              </div>

              <div className="rounded-[18px] border border-[var(--border)] bg-white p-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-foreground)]">
                  Check Firestore
                </p>
                <code className="mt-2 block rounded-[12px] bg-[var(--muted)] px-3 py-2 text-[12px] text-[var(--foreground)]">
                  {data?.commands?.checkFirestore || "-"}
                </code>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Warnings"
            title="Peringatan sebelum import 2.500 data"
            description="Ini yang paling penting dibaca sebelum eksekusi append besar."
          />
          <PremiumCardBody className="space-y-3">
            {(data?.warnings ?? []).length ? (
              data?.warnings?.map((warning, index) => (
                <div
                  key={`${index}-${warning}`}
                  className="rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{warning}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                Tidak ada warning khusus.
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>

        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/members">
            <Button variant="secondary">Back to Members</Button>
          </Link>
          <Link href="/admin/members/access">
            <Button variant="secondary">Access</Button>
          </Link>
          <Link href="/admin/members/activation">
            <Button variant="secondary">Activation</Button>
          </Link>
          <Link href="/admin/members/entitlements">
            <Button variant="secondary">Entitlements</Button>
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}