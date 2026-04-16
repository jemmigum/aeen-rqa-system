"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Save, Video } from "lucide-react";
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

type ZoomSettings = {
  mode: "global" | "class-specific";
  globalZoomLink: string;
  waitingRoomEnabled: boolean;
  requirePasscode: boolean;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: ZoomSettings = {
  mode: "global",
  globalZoomLink: "",
  waitingRoomEnabled: true,
  requirePasscode: false,
};

export default function AdminZoomPage() {
  const [form, setForm] = useState<ZoomSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/zoom-settings", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<ZoomSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat zoom settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat zoom manager");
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

      const response = await fetch("/api/admin/zoom-settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<ZoomSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan zoom settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Zoom manager berhasil disimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan zoom manager");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Zoom Manager" subtitle="Memuat pengaturan Zoom." />
        <LoadingState title="Memuat Zoom Manager" />
      </DashboardShell>
    );
  }

  if (error && !form.mode) {
    return (
      <DashboardShell>
        <Topbar title="Zoom Manager" subtitle="Kontrol Zoom internal." />
        <ErrorState
          title="Gagal memuat Zoom Manager"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Zoom Manager"
        subtitle="Mode global atau class-specific, fallback Zoom, waiting room, dan passcode."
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
                Simpan Zoom
              </>
            )}
          </Button>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Zoom Control"
              title="Atur pola Zoom tenant"
              description="Manager ini dipakai supaya dashboard guru, siswa, dan reminder punya fallback yang jelas."
              action={
                <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                  <Video className="h-5 w-5" />
                </div>
              }
            />
            <PremiumCardBody className="grid gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Mode Zoom</label>
                <select
                  value={form.mode}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      mode: e.target.value as "global" | "class-specific",
                    }))
                  }
                  className="h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-4 text-sm outline-none"
                >
                  <option value="global">Global</option>
                  <option value="class-specific">Class-specific</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Global Zoom Link</label>
                <Input
                  value={form.globalZoomLink}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      globalZoomLink: e.target.value,
                    }))
                  }
                  placeholder="https://zoom.us/j/..."
                />
              </div>

              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={form.waitingRoomEnabled}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      waitingRoomEnabled: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">Aktifkan Waiting Room</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Cocok untuk screening peserta sebelum masuk kelas.
                  </p>
                </div>
              </label>

              <label className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3">
                <input
                  type="checkbox"
                  checked={form.requirePasscode}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      requirePasscode: e.target.checked,
                    }))
                  }
                />
                <div>
                  <p className="text-sm font-medium">Wajibkan Passcode</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Tambahan keamanan untuk kelas sensitif.
                  </p>
                </div>
              </label>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Operational Reading"
              title="Cara membaca setting ini"
              description="Supaya admin tidak bingung implikasi tiap mode."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[13px] font-medium">Mode Global</p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Semua kelas yang belum punya Zoom sendiri akan memakai fallback
                  link global.
                </p>
              </div>

              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[13px] font-medium">Mode Class-Specific</p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Kelas boleh punya Zoom masing-masing, tapi fallback global
                  tetap berguna saat ada kekosongan konfigurasi.
                </p>
              </div>

              <div className="rounded-[20px] bg-[var(--muted)] p-4">
                <p className="text-[12px] text-[var(--muted-foreground)]">
                  Snapshot
                </p>
                <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                  Mode <strong>{form.mode}</strong>
                  <br />
                  Waiting room{" "}
                  <strong>{form.waitingRoomEnabled ? "aktif" : "mati"}</strong>
                  <br />
                  Passcode{" "}
                  <strong>{form.requirePasscode ? "aktif" : "mati"}</strong>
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