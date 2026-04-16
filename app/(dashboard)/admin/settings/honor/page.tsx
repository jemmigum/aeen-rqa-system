"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, HandCoins, Loader2, Save } from "lucide-react";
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

type HonorSettings = {
  honorPerSession: number;
  honorPerStudentUnit: number;
  bonusPerPerfectAttendance: number;
  penaltyPerMissingReport: number;
  autoApproveEnabled: boolean;
  payoutCycle: "weekly" | "biweekly" | "monthly";
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: HonorSettings = {
  honorPerSession: 50000,
  honorPerStudentUnit: 0,
  bonusPerPerfectAttendance: 0,
  penaltyPerMissingReport: 0,
  autoApproveEnabled: false,
  payoutCycle: "monthly",
};

export default function AdminHonorSettingsPage() {
  const [form, setForm] = useState<HonorSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/honor", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<HonorSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat honor settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat honor settings");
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

      const response = await fetch("/api/admin/settings/honor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<HonorSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan honor settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Honor settings berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan honor settings"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Honor Settings" subtitle="Memuat honor settings." />
        <LoadingState title="Memuat Honor Settings" />
      </DashboardShell>
    );
  }

  if (error && !form.honorPerSession) {
    return (
      <DashboardShell>
        <Topbar title="Honor Settings" subtitle="Aturan honor guru." />
        <ErrorState
          title="Gagal memuat Honor Settings"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Honor Settings"
        subtitle="Honor per sesi, per unit, bonus, penalty, auto approve, dan payout cycle."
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
                Simpan Honor
              </>
            )}
          </Button>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Honor Rule"
            title="Atur honor default guru"
            description="Dipakai untuk pembacaan payout dan review honor request."
            action={
              <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                <HandCoins className="h-5 w-5" />
              </div>
            }
          />
          <PremiumCardBody className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Honor per Session</label>
              <Input
                type="number"
                value={form.honorPerSession}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    honorPerSession: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Honor per Student Unit</label>
              <Input
                type="number"
                value={form.honorPerStudentUnit}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    honorPerStudentUnit: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Bonus Perfect Attendance</label>
              <Input
                type="number"
                value={form.bonusPerPerfectAttendance}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    bonusPerPerfectAttendance: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Penalty Missing Report</label>
              <Input
                type="number"
                value={form.penaltyPerMissingReport}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    penaltyPerMissingReport: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Payout Cycle</label>
              <select
                value={form.payoutCycle}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    payoutCycle: e.target.value as HonorSettings["payoutCycle"],
                  }))
                }
                className="h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-4 text-sm outline-none"
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
              <input
                type="checkbox"
                checked={form.autoApproveEnabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    autoApproveEnabled: e.target.checked,
                  }))
                }
              />
              <div>
                <p className="text-sm font-medium">Auto Approve Honor</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Cocok bila proses honor sudah sangat rapi.
                </p>
              </div>
            </label>
          </PremiumCardBody>
        </PremiumCard>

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