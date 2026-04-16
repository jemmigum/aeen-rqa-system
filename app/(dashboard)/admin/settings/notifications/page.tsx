"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BellRing, Loader2, Save } from "lucide-react";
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

type NotificationSettings = {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  paymentReceiptEnabled: boolean;
  honorStatusEnabled: boolean;
  adminDigestEnabled: boolean;
  adminDigestHour: number;
  copyReminderToAdmin: boolean;
  updatedAt?: string;
};

type ApiResponse<T> = {
  ok?: boolean;
  data?: T;
  message?: string;
};

const EMPTY_FORM: NotificationSettings = {
  inAppEnabled: true,
  emailEnabled: false,
  whatsappEnabled: true,
  paymentReceiptEnabled: true,
  honorStatusEnabled: true,
  adminDigestEnabled: true,
  adminDigestHour: 18,
  copyReminderToAdmin: true,
};

export default function AdminNotificationSettingsPage() {
  const [form, setForm] = useState<NotificationSettings>(EMPTY_FORM);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/admin/settings/notifications", {
        cache: "no-store",
      });
      const json = (await response.json()) as ApiResponse<NotificationSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat notification settings");
      }

      setForm(json.data ?? EMPTY_FORM);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat notification settings"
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

      const response = await fetch("/api/admin/settings/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = (await response.json()) as ApiResponse<NotificationSettings>;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal menyimpan notification settings");
      }

      setForm(json.data ?? EMPTY_FORM);
      setSuccess("Notification settings berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan notification settings"
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Notification Settings" subtitle="Memuat notification settings." />
        <LoadingState title="Memuat Notification Settings" />
      </DashboardShell>
    );
  }

  if (error && !form.inAppEnabled && !form.whatsappEnabled) {
    return (
      <DashboardShell>
        <Topbar title="Notification Settings" subtitle="Kanal notifikasi internal." />
        <ErrorState
          title="Gagal memuat Notification Settings"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Notification Settings"
        subtitle="In-app, email, WhatsApp, receipt pembayaran, status honor, dan admin digest."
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
                Simpan Notifications
              </>
            )}
          </Button>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Notification Channel"
            title="Atur kanal notifikasi"
            description="Dipakai untuk reminder, payment receipt, honor status, dan digest admin."
            action={
              <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[rgba(37,134,154,0.12)] text-[var(--brand-primary-strong)]">
                <BellRing className="h-5 w-5" />
              </div>
            }
          />
          <PremiumCardBody className="grid gap-4 md:grid-cols-2">
            {[
              ["In-App", "inAppEnabled"],
              ["Email", "emailEnabled"],
              ["WhatsApp", "whatsappEnabled"],
              ["Payment Receipt", "paymentReceiptEnabled"],
              ["Honor Status", "honorStatusEnabled"],
              ["Admin Digest", "adminDigestEnabled"],
              ["Copy Reminder to Admin", "copyReminderToAdmin"],
            ].map(([label, key]) => (
              <label
                key={key}
                className="flex items-center gap-3 rounded-[16px] border border-[var(--border)] bg-white px-4 py-3"
              >
                <input
                  type="checkbox"
                  checked={Boolean(form[key as keyof NotificationSettings])}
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

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">Admin Digest Hour</label>
              <Input
                type="number"
                value={form.adminDigestHour}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    adminDigestHour: Number(e.target.value),
                  }))
                }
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