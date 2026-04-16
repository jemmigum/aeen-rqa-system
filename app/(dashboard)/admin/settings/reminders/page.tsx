"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BellRing,
  Loader2,
  RefreshCcw,
  Save,
  Send,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

type ReminderSettings = {
  unpaidReminderEnabled?: boolean;
  unpaidReminderHoursBefore?: number;
  missingReportReminderEnabled?: boolean;
  missingReportHoursAfter?: number;
  atRiskFollowupEnabled?: boolean;
  retryLimit?: number;
  adminCcEnabled?: boolean;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
  total?: number;
  processed?: number;
};

const EMPTY_FORM: ReminderSettings = {
  unpaidReminderEnabled: true,
  unpaidReminderHoursBefore: 24,
  missingReportReminderEnabled: true,
  missingReportHoursAfter: 6,
  atRiskFollowupEnabled: true,
  retryLimit: 3,
  adminCcEnabled: true,
};

export default function AdminRemindersPage() {
  const [form, setForm] = useState<ReminderSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isBuildingQueue, setIsBuildingQueue] = useState(false);
  const [isRunningQueue, setIsRunningQueue] = useState(false);

  const [lastBuiltQueue, setLastBuiltQueue] = useState<number | null>(null);
  const [lastProcessedQueue, setLastProcessedQueue] = useState<number | null>(
    null
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/reminders", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<ReminderSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat reminder settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat reminder panel");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleSave() {
    try {
      setIsSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/admin/settings/reminders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<ReminderSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan reminder settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Reminder delivery panel berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan reminder panel"
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleBuildQueue() {
    try {
      setIsBuildingQueue(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/admin/reminder/queue-build", {
        method: "POST",
      });

      const json = (await response.json()) as ApiResponse<unknown>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal build reminder queue");
      }

      setLastBuiltQueue(json.total ?? 0);
      setSuccess(`Reminder queue dibentuk. Total queue: ${json.total ?? 0}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal build reminder queue"
      );
    } finally {
      setIsBuildingQueue(false);
    }
  }

  async function handleRunQueue() {
    try {
      setIsRunningQueue(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/admin/reminder/run", {
        method: "POST",
      });

      const json = (await response.json()) as ApiResponse<unknown>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal run reminder queue");
      }

      setLastProcessedQueue(json.processed ?? 0);
      setSuccess(
        `Reminder queue dijalankan. Queue diproses: ${json.processed ?? 0}.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menjalankan reminder queue"
      );
    } finally {
      setIsRunningQueue(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Reminder Delivery Panel" subtitle="Memuat reminder panel." />
        <LoadingState title="Memuat Reminder Delivery Panel" />
      </DashboardShell>
    );
  }

  if (error && !form.retryLimit) {
    return (
      <DashboardShell>
        <Topbar
          title="Reminder Delivery Panel"
          subtitle="Kontrol reminder internal."
        />
        <ErrorState
          title="Gagal memuat Reminder Delivery Panel"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Reminder Delivery Panel"
        subtitle="Rule reminder, queue build, run queue, retry limit, dan admin copy."
      />

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/settings">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
          </Link>

          <Button onClick={() => void handleSave()} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Simpan Reminder
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            onClick={() => void handleBuildQueue()}
            disabled={isBuildingQueue}
          >
            {isBuildingQueue ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building...
              </>
            ) : (
              <>
                <RefreshCcw className="h-4 w-4" />
                Build Queue
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            onClick={() => void handleRunQueue()}
            disabled={isRunningQueue}
          >
            {isRunningQueue ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Run Queue
              </>
            )}
          </Button>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Delivery Rule"
              title="Atur rule reminder"
              description="Panel ini menyelesaikan sisi delivery sebelum masuk ke super admin."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                  <BellRing className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="grid gap-4">
              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={Boolean(form.unpaidReminderEnabled)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      unpaidReminderEnabled: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">Aktifkan Unpaid Reminder</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Untuk invoice atau pembayaran yang belum selesai.
                  </p>
                </div>
              </label>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Unpaid Reminder (jam sebelum)
                </label>
                <Input
                  type="number"
                  value={form.unpaidReminderHoursBefore ?? 24}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      unpaidReminderHoursBefore: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={Boolean(form.missingReportReminderEnabled)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      missingReportReminderEnabled: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">
                    Aktifkan Missing Report Reminder
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Untuk laporan guru yang belum masuk.
                  </p>
                </div>
              </label>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Missing Report (jam sesudah)
                </label>
                <Input
                  type="number"
                  value={form.missingReportHoursAfter ?? 6}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      missingReportHoursAfter: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={Boolean(form.atRiskFollowupEnabled)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      atRiskFollowupEnabled: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">Aktifkan At-Risk Follow-up</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Untuk siswa risk / decay / warning follow-up.
                  </p>
                </div>
              </label>

              <div className="space-y-2">
                <label className="text-sm font-medium">Retry Limit</label>
                <Input
                  type="number"
                  value={form.retryLimit ?? 3}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      retryLimit: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={Boolean(form.adminCcEnabled)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      adminCcEnabled: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">Copy Reminder ke Admin</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Supaya admin tetap bisa memonitor pengiriman penting.
                  </p>
                </div>
              </label>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Delivery Execution"
              title="Panel delivery operasional"
              description="Tempat admin menjalankan queue tanpa harus pindah ke engine page."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[13px] font-medium">Build Queue</p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Menyusun queue reminder sesuai rule aktif dan kondisi tenant.
                </p>
                <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
                  Last built: <strong>{lastBuiltQueue ?? 0}</strong>
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[13px] font-medium">Run Queue</p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Menjalankan delivery untuk queue yang masih pending.
                </p>
                <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
                  Last processed: <strong>{lastProcessedQueue ?? 0}</strong>
                </p>
              </div>

              <div className="rounded-[20px] bg-[var(--muted)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">
                  Rekomendasi alur
                </p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  1. Simpan rule reminder
                  <br />
                  2. Build queue
                  <br />
                  3. Run queue
                  <br />
                  4. Monitor retry bila perlu
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        {error ? (
          <div className="rounded-[18px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {success ? (
          <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {success}
          </div>
        ) : null}
      </div>
    </DashboardShell>
  );
}