"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, RefreshCcw, Clock3 } from "lucide-react";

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
import { EmptyState } from "@/components/states/empty-state";
import { StatusPill } from "@/components/data-table/status-pill";
import { getParentPortalOverviewApi } from "@/lib/api/parent-portal";
import type { ParentPortalOverview } from "@/types/parent-portal";

type StudentMeResponse = {
  ok?: boolean;
  profile?: {
    studentId: string;
    fullName: string;
    phone: string;
    email: string;
    className: string;
    program: string;
    memberStatus: string;
    billingStatus: string;
    accessTier: string;
  };
  message?: string;
};

const POLL_INTERVAL_MS = 15000;

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatRefreshTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export default function StudentNotificationsPage() {
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [overview, setOverview] = useState<ParentPortalOverview | null>(null);
  const [isResolvingStudent, setIsResolvingStudent] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState("");
  const [error, setError] = useState("");

  const mountedRef = useRef(true);

  async function resolveStudentSession() {
    const response = await fetch("/api/auth/siswa/me", {
      cache: "no-store",
    });

    const json = (await response.json()) as StudentMeResponse;

    if (!response.ok || !json.ok || !json.profile?.studentId) {
      throw new Error(json.message || "Session siswa tidak ditemukan.");
    }

    return json.profile;
  }

  const loadNotifications = useCallback(
    async (activeStudentId: string) => {
      const response = await getParentPortalOverviewApi(activeStudentId);

      if (!mountedRef.current) return;

      setOverview(response.overview || null);
      setLastSyncedAt(new Date().toISOString());
    },
    [],
  );

  const loadData = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      try {
        if (mode === "initial") {
          setIsResolvingStudent(true);
          setIsLoading(true);
        } else {
          setIsRefreshing(true);
        }

        setError("");

        const profile = await resolveStudentSession();

        if (!mountedRef.current) return;

        setStudentId(profile.studentId);
        setStudentName(profile.fullName || profile.studentId);

        await loadNotifications(profile.studentId);
      } catch (err) {
        if (!mountedRef.current) return;

        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat notifikasi siswa",
        );

        if (mode === "initial") {
          setOverview(null);
          setStudentId("");
          setStudentName("");
        }
      } finally {
        if (!mountedRef.current) return;

        setIsResolvingStudent(false);
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [loadNotifications],
  );

  useEffect(() => {
    mountedRef.current = true;
    void loadData("initial");

    const interval = window.setInterval(() => {
      void loadData("refresh");
    }, POLL_INTERVAL_MS);

    return () => {
      mountedRef.current = false;
      window.clearInterval(interval);
    };
  }, [loadData]);

  return (
    <DashboardShell>
      <Topbar
        title="Notifikasi Anak"
        subtitle={
          studentId
            ? `Reminder dan notifikasi penting untuk ${studentName || studentId}`
            : "Membaca notifikasi dari session siswa aktif."
        }
      />

      {isResolvingStudent ? (
        <LoadingState title="Mencari identitas siswa aktif" />
      ) : isLoading ? (
        <LoadingState title="Memuat notifikasi siswa" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat notifikasi siswa"
          description={error}
          onAction={() => void loadData("initial")}
        />
      ) : !overview ? (
        <EmptyState
          title="Belum ada notifikasi"
          description="Data notifikasi belum tersedia untuk siswa ini."
        />
      ) : (
        <>
          <div className="mb-5 rounded-[18px] border border-[rgba(37,134,154,0.16)] bg-[rgba(37,134,154,0.05)] px-4 py-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--brand-primary-strong)]">
                  Notifikasi realtime siswa
                </p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Halaman ini auto refresh setiap {POLL_INTERVAL_MS / 1000} detik
                  agar info terbaru dari laporan guru cepat terlihat.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600">
                  <Clock3 className="h-3.5 w-3.5" />
                  Sinkron terakhir: {formatRefreshTime(lastSyncedAt)}
                </span>
                <Button
                  variant="secondary"
                  onClick={() => void loadData("refresh")}
                  disabled={isRefreshing}
                >
                  <RefreshCcw
                    className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
              </div>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Notifications"
                title="Inbox notifikasi"
                description="Notifikasi dashboard yang bisa dibaca orang tua / siswa."
              />
              <PremiumCardBody className="space-y-3">
                {overview.notifications.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Belum ada notifikasi masuk.
                  </p>
                ) : (
                  overview.notifications.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <BellRing className="h-4 w-4 text-[var(--brand-primary-strong)]" />
                            <p className="font-semibold">{item.title}</p>
                          </div>
                          <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                            {item.message}
                          </p>
                          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                            {formatDateTime(item.createdAt)}
                          </p>
                        </div>

                        <StatusPill value={item.isRead ? "read" : "unread"} />
                      </div>
                    </div>
                  ))
                )}
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Reminders"
                title="Reminder pribadi"
                description="Reminder dari engine admin yang berkaitan langsung dengan anak ini."
              />
              <PremiumCardBody className="space-y-3">
                {overview.reminders.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Belum ada reminder aktif.
                  </p>
                ) : (
                  overview.reminders.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold">{item.title}</p>
                          <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                            {item.message}
                          </p>
                          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                            Scheduled: {formatDateTime(item.scheduledAt)}
                          </p>
                          {item.actionLabel ? (
                            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                              Aksi: {item.actionLabel}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <StatusPill value={item.status} />
                          {item.priority ? (
                            <StatusPill value={item.priority} />
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </PremiumCardBody>
            </PremiumCard>
          </div>
        </>
      )}
    </DashboardShell>
  );
}