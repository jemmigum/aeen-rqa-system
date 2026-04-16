"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Save, ToggleLeft } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

type FeatureSettings = {
  parentPortalEnabled: boolean;
  growthEngineEnabled: boolean;
  automationEngineEnabled: boolean;
  honorSystemEnabled: boolean;
  billingSystemEnabled: boolean;
  decisionEngineEnabled: boolean;
  schedulerEnabled: boolean;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: FeatureSettings = {
  parentPortalEnabled: true,
  growthEngineEnabled: true,
  automationEngineEnabled: true,
  honorSystemEnabled: true,
  billingSystemEnabled: true,
  decisionEngineEnabled: true,
  schedulerEnabled: true,
};

export default function AdminFeaturesPage() {
  const [form, setForm] = useState<FeatureSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/features", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<FeatureSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat feature settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat feature settings"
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

      const response = await fetch("/api/admin/settings/features", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<FeatureSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan feature settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Feature settings berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan feature settings"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Feature Flags" subtitle="Memuat feature flags." />
        <LoadingState title="Memuat Feature Flags" />
      </DashboardShell>
    );
  }

  if (error && !form.parentPortalEnabled && !form.schedulerEnabled) {
    return (
      <DashboardShell>
        <Topbar title="Feature Flags" subtitle="Kontrol fitur tenant internal." />
        <ErrorState
          title="Gagal memuat Feature Flags"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  const items: Array<[string, keyof FeatureSettings]> = [
    ["Parent Portal", "parentPortalEnabled"],
    ["Growth Engine", "growthEngineEnabled"],
    ["Automation Engine", "automationEngineEnabled"],
    ["Honor System", "honorSystemEnabled"],
    ["Billing System", "billingSystemEnabled"],
    ["Decision Engine", "decisionEngineEnabled"],
    ["Scheduler Engine", "schedulerEnabled"],
  ];

  return (
    <DashboardShell>
      <Topbar
        title="Feature Flags"
        subtitle="Kontrol rollout fitur tenant internal supaya perubahan admin panel tetap aman."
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
                Simpan Features
              </>
            )}
          </Button>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Feature Control"
            title="Atur fitur tenant"
            description="Feature flags ini membantu rollout bertahap tanpa harus lompat ke multi-tenant."
            action={
              <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                <ToggleLeft className="h-5 w-5" />
              </div>
            }
          />
          <PremiumCardBody className="grid gap-4 md:grid-cols-2">
            {items.map(([label, key]) => (
              <label
                key={key}
                className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3"
              >
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      [key]: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">{label}</p>
                </div>
              </label>
            ))}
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