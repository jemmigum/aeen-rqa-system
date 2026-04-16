"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CreditCard, Loader2, Save } from "lucide-react";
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

type BillingSettings = {
  registrationFeeDefault: number;
  monthlyFeeDefault: number;
  dueDayOfMonth: number;
  gracePeriodDays: number;
  partialPaymentEnabled: boolean;
  xenditEnabled: boolean;
  paymentNotes: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: BillingSettings = {
  registrationFeeDefault: 150000,
  monthlyFeeDefault: 300000,
  dueDayOfMonth: 10,
  gracePeriodDays: 3,
  partialPaymentEnabled: true,
  xenditEnabled: false,
  paymentNotes: "",
};

export default function AdminBillingSettingsPage() {
  const [form, setForm] = useState<BillingSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/billing", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<BillingSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat billing settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat billing settings"
      );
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

      const response = await fetch("/api/admin/settings/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<BillingSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan billing settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Billing settings berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan billing settings"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Billing Settings" subtitle="Memuat billing settings." />
        <LoadingState title="Memuat Billing Settings" />
      </DashboardShell>
    );
  }

  if (error && !form.monthlyFeeDefault) {
    return (
      <DashboardShell>
        <Topbar title="Billing Settings" subtitle="Aturan tagihan default." />
        <ErrorState
          title="Gagal memuat Billing Settings"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Billing Settings"
        subtitle="Biaya daftar, SPP default, jatuh tempo, grace period, partial payment, dan catatan pembayaran."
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
                Simpan Billing
              </>
            )}
          </Button>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Billing Rule"
            title="Atur billing default tenant"
            description="Aturan ini dipakai untuk invoice cycle dan kebijakan pembayaran."
            action={
              <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                <CreditCard className="h-5 w-5" />
              </div>
            }
          />
          <PremiumCardBody className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Biaya Daftar Default</label>
              <Input
                type="number"
                value={form.registrationFeeDefault}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    registrationFeeDefault: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">SPP Default</label>
              <Input
                type="number"
                value={form.monthlyFeeDefault}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    monthlyFeeDefault: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Due Day of Month</label>
              <Input
                type="number"
                value={form.dueDayOfMonth}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    dueDayOfMonth: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Grace Period (hari)</label>
              <Input
                type="number"
                value={form.gracePeriodDays}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    gracePeriodDays: Number(e.target.value),
                  }))
                }
              />
            </div>

            <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 md:col-span-2">
              <input
                type="checkbox"
                checked={form.partialPaymentEnabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    partialPaymentEnabled: e.target.checked,
                  }))
                }
              />
              <div>
                <p className="text-sm font-medium">Aktifkan Partial Payment</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Siswa/ortu bisa membayar sebagian dulu.
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 md:col-span-2">
              <input
                type="checkbox"
                checked={form.xenditEnabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    xenditEnabled: e.target.checked,
                  }))
                }
              />
              <div>
                <p className="text-sm font-medium">Aktifkan Xendit</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  Menandai billing siap payment gateway.
                </p>
              </div>
            </label>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Catatan Pembayaran</label>
              <textarea
                value={form.paymentNotes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    paymentNotes: e.target.value,
                  }))
                }
                className="min-h-[120px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none"
                placeholder="Catatan billing untuk admin / invoice / parent portal"
              />
            </div>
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