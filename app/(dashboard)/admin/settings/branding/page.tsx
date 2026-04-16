"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BrushCleaning, Loader2, Save } from "lucide-react";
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

type BrandingSettings = {
  heroTitle: string;
  heroSubtitle: string;
  primaryColor: string;
  accentColor: string;
  logoUrl: string;
  footerText: string;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: BrandingSettings = {
  heroTitle: "",
  heroSubtitle: "",
  primaryColor: "#25869a",
  accentColor: "#fbad3f",
  logoUrl: "",
  footerText: "",
};

export default function AdminBrandingPage() {
  const [form, setForm] = useState<BrandingSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/branding", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<BrandingSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat branding settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat branding manager"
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

      const response = await fetch("/api/admin/settings/branding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<BrandingSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan branding settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Branding & logo manager berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan branding manager"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Branding Manager" subtitle="Memuat branding AEEN." />
        <LoadingState title="Memuat Branding Manager" />
      </DashboardShell>
    );
  }

  if (error && !form.primaryColor) {
    return (
      <DashboardShell>
        <Topbar title="Branding Manager" subtitle="Brand & logo control." />
        <ErrorState
          title="Gagal memuat Branding Manager"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Branding & Logo Manager"
        subtitle="Hero text, logo URL, warna brand, footer, dan preview visual AEEN."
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
                Simpan Branding
              </>
            )}
          </Button>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Brand Control"
              title="Atur identitas visual lembaga"
              description="Panel ini dipakai untuk identitas portal, dashboard, CTA, dan tampilan support AEEN."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                  <BrushCleaning className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="grid gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Hero Title</label>
                <Input
                  value={form.heroTitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, heroTitle: e.target.value }))
                  }
                  placeholder="Hafal Quran Mudah untuk Orang Sibuk"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Hero Subtitle</label>
                <textarea
                  value={form.heroSubtitle}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      heroSubtitle: e.target.value,
                    }))
                  }
                  placeholder="Tulisan pendukung utama untuk portal / landing internal"
                  className="min-h-[120px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Primary Color</label>
                  <Input
                    value={form.primaryColor}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        primaryColor: e.target.value,
                      }))
                    }
                    placeholder="#25869a"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Accent Color</label>
                  <Input
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        accentColor: e.target.value,
                      }))
                    }
                    placeholder="#fbad3f"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Logo URL</label>
                <Input
                  value={form.logoUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                  }
                  placeholder="https://.../logo.png"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Footer Text</label>
                <textarea
                  value={form.footerText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      footerText: e.target.value,
                    }))
                  }
                  placeholder="Teks footer admin / parent portal"
                  className="min-h-[96px] w-full rounded-[16px] border border-[var(--border)] bg-white px-4 py-3 text-sm outline-none"
                />
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Preview"
              title="Preview branding nyata"
              description="Simulasi tampilan brand yang bisa dibaca admin sebelum dipakai live."
            />
            <PremiumCardBody className="space-y-4">
              <div
                className="overflow-hidden rounded-[28px] border bg-white p-6"
                style={{ borderColor: form.primaryColor || "#25869a" }}
              >
                <div
                  className="inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]"
                  style={{
                    borderColor: form.primaryColor || "#25869a",
                    color: form.primaryColor || "#25869a",
                    backgroundColor: `${form.primaryColor || "#25869a"}14`,
                  }}
                >
                  Preview Branding
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <div
                    className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border bg-slate-50 text-[11px] text-slate-500"
                    style={{ borderColor: form.primaryColor || "#25869a" }}
                  >
                    {form.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={form.logoUrl}
                        alt="Logo brand"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      "LOGO"
                    )}
                  </div>

                  <div>
                    <p
                      className="text-xl font-semibold tracking-tight"
                      style={{ color: form.primaryColor || "#25869a" }}
                    >
                      {form.heroTitle || "Hero title belum diisi"}
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {form.heroSubtitle || "Hero subtitle belum diisi."}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  <div
                    className="rounded-full px-4 py-2 text-sm font-medium text-white"
                    style={{ backgroundColor: form.primaryColor || "#25869a" }}
                  >
                    CTA Utama
                  </div>
                  <div
                    className="rounded-full px-4 py-2 text-sm font-medium"
                    style={{
                      backgroundColor: form.accentColor || "#fbad3f",
                      color: "#111827",
                    }}
                  >
                    CTA Accent
                  </div>
                </div>

                <div className="mt-8 border-t pt-4 text-xs text-slate-500">
                  {form.footerText || "Footer text belum diisi"}
                </div>
              </div>

              <div className="rounded-[20px] bg-[var(--muted)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">
                  Snapshot
                </p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Primary <strong>{form.primaryColor || "-"}</strong>
                  <br />
                  Accent <strong>{form.accentColor || "-"}</strong>
                  <br />
                  Logo <strong>{form.logoUrl || "-"}</strong>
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