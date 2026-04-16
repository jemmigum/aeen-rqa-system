"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Loader2, Save } from "lucide-react";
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

type GeneralSettings = {
  institutionName: string;
  timezone: string;
  supportWhatsapp: string;
  supportEmail: string;
  address: string;
  notes: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: GeneralSettings = {
  institutionName: "",
  timezone: "Asia/Jakarta",
  supportWhatsapp: "",
  supportEmail: "",
  address: "",
  notes: "",
};

export default function AdminGeneralSettingsPage() {
  const [form, setForm] = useState<GeneralSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/general", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<GeneralSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat general settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat general settings"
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

      const response = await fetch("/api/admin/settings/general", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<GeneralSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan general settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("General settings berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan general settings"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="General Identity"
          subtitle="Memuat identitas dasar lembaga."
        />
        <LoadingState title="Memuat General Identity" />
      </DashboardShell>
    );
  }

  if (error && !form.institutionName && !form.timezone) {
    return (
      <DashboardShell>
        <Topbar
          title="General Identity"
          subtitle="Nama lembaga, timezone, dan kontak utama."
        />
        <ErrorState
          title="Gagal memuat General Identity"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="General Identity"
        subtitle="Nama lembaga, timezone, kontak utama, alamat, dan catatan global."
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
                Simpan General
              </>
            )}
          </Button>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Institution Identity"
            title="Identitas lembaga"
            description="Dipakai di dashboard, parent portal, dan komunikasi operasional."
            action={
              <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                <Building2 className="h-5 w-5" />
              </div>
            }
          />
          <PremiumCardBody className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nama Lembaga</label>
              <Input
                value={form.institutionName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    institutionName: e.target.value,
                  }))
                }
                placeholder="Rumah Quran AEEN"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Timezone</label>
              <Input
                value={form.timezone}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    timezone: e.target.value,
                  }))
                }
                placeholder="Asia/Jakarta"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">WhatsApp Support</label>
              <Input
                value={form.supportWhatsapp}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    supportWhatsapp: e.target.value,
                  }))
                }
                placeholder="+62xxxxxxxxxxx"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Email Support</label>
              <Input
                value={form.supportEmail}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    supportEmail: e.target.value,
                  }))
                }
                placeholder="support@aeen.id"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Alamat</label>
              <textarea
                value={form.address}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    address: e.target.value,
                  }))
                }
                placeholder="Alamat operasional lembaga"
                className="min-h-[100px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Catatan Global</label>
              <textarea
                value={form.notes}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    notes: e.target.value,
                  }))
                }
                placeholder="Catatan umum operasional admin"
                className="min-h-[120px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none"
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