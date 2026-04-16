"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BellRing,
  CreditCard,
  Wallet,
  AlertTriangle,
  RefreshCcw,
  ExternalLink,
  Clock3,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { getStudentReminderInboxApi } from "@/lib/api/student-reminders";
import type {
  ReminderDashboardNotificationItem,
  ReminderQueueItem,
  StudentReminderInboxInvoiceItem,
} from "@/types/reminder";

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

function formatCurrency(value?: number) {
  if (typeof value !== "number") return "-";
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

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

export default function StudentRemindersPage() {
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [notifications, setNotifications] = useState<
    ReminderDashboardNotificationItem[]
  >([]);
  const [reminders, setReminders] = useState<ReminderQueueItem[]>([]);
  const [invoices, setInvoices] = useState<StudentReminderInboxInvoiceItem[]>(
    [],
  );
  const [summary, setSummary] = useState({
    notificationCount: 0,
    activeReminderCount: 0,
    overdueInvoiceCount: 0,
    totalOutstandingAmount: 0,
  });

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

  const loadInbox = useCallback(async (activeStudentId: string) => {
    const response = await getStudentReminderInboxApi(activeStudentId);

    if (!mountedRef.current) return;

    setNotifications(response.notifications || []);
    setReminders(response.reminders || []);
    setInvoices(response.invoices || []);
    setSummary(
      response.summary || {
        notificationCount: 0,
        activeReminderCount: 0,
        overdueInvoiceCount: 0,
        totalOutstandingAmount: 0,
      },
    );
    setLastSyncedAt(new Date().toISOString());
  }, []);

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

        await loadInbox(profile.studentId);
      } catch (err) {
        if (!mountedRef.current) return;

        setError(
          err instanceof Error ? err.message : "Gagal memuat inbox reminder",
        );

        if (mode === "initial") {
          setNotifications([]);
          setReminders([]);
          setInvoices([]);
          setSummary({
            notificationCount: 0,
            activeReminderCount: 0,
            overdueInvoiceCount: 0,
            totalOutstandingAmount: 0,
          });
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
    [loadInbox],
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

  const outstandingInvoices = useMemo(
    () => invoices.filter((item) => item.outstandingAmount > 0),
    [invoices],
  );

  return (
    <DashboardShell>
      <Topbar
        title="Reminder & Pembayaran"
        subtitle={
          studentId
            ? `Inbox reminder siswa aktif untuk ${studentName || studentId}`
            : "Membaca reminder dari session siswa aktif."
        }
      />

      {isResolvingStudent ? (
        <LoadingState title="Mencari identitas siswa aktif" />
      ) : isLoading ? (
        <LoadingState title="Memuat inbox reminder siswa" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat inbox reminder"
          description={error}
          onAction={() => void loadData("initial")}
        />
      ) : !studentId ? (
        <EmptyState
          title="Student ID belum ditemukan"
          description="Session siswa belum tersedia."
        />
      ) : (
        <>
          <div className="mb-5 rounded-[18px] border border-[rgba(37,134,154,0.16)] bg-[rgba(37,134,154,0.05)] px-4 py-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--brand-primary-strong)]">
                  Inbox realtime siswa
                </p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Halaman ini auto refresh setiap {POLL_INTERVAL_MS / 1000} detik
                  agar update reminder/notifikasi cepat terlihat saat admin atau
                  guru mengisi data.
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

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Notifikasi"
              value={String(summary.notificationCount)}
              helper="Reminder dashboard yang masuk"
              icon={<BellRing className="h-5 w-5" />}
            />
            <KpiCard
              title="Reminder Aktif"
              value={String(summary.activeReminderCount)}
              helper="Queue terkait siswa ini"
              icon={<RefreshCcw className="h-5 w-5" />}
            />
            <KpiCard
              title="Invoice Overdue"
              value={String(summary.overdueInvoiceCount)}
              helper="Butuh follow-up pembayaran"
              icon={<AlertTriangle className="h-5 w-5" />}
              tone="danger"
            />
            <KpiCard
              title="Total Outstanding"
              value={formatCurrency(summary.totalOutstandingAmount)}
              helper="Sisa tagihan aktif"
              icon={<Wallet className="h-5 w-5" />}
              tone="warning"
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Inbox"
                title="Notifikasi untuk orang tua / siswa"
                description="Reminder dashboard yang sudah masuk dari engine admin."
              />
              <PremiumCardBody className="space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Belum ada notifikasi dashboard untuk siswa ini.
                  </p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                            {item.message}
                          </p>
                        </div>
                        <StatusPill value={item.isRead ? "read" : "unread"} />
                      </div>
                      <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  ))
                )}
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Queue Snapshot"
                title="Reminder yang terkait siswa ini"
                description="Dipakai admin untuk follow-up dan tetap bisa dibaca oleh orang tua / siswa."
              />
              <PremiumCardBody className="space-y-3">
                {reminders.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Belum ada queue reminder aktif untuk siswa ini.
                  </p>
                ) : (
                  reminders.slice(0, 8).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                            {item.message}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <StatusPill value={item.status} />
                          <StatusPill value={item.priority} />
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                        Scheduled: {formatDateTime(item.scheduledAt)}
                      </p>
                    </div>
                  ))
                )}
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Payment Follow-Up"
                title="Tagihan & tindakan pembayaran"
                description="Bagian ini penting untuk retention dan cashflow."
              />
              <PremiumCardBody className="space-y-4">
                {outstandingInvoices.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Tidak ada tagihan outstanding untuk siswa ini.
                  </p>
                ) : (
                  outstandingInvoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      className="flex flex-col gap-4 rounded-[20px] border border-[var(--border)] bg-white p-4 md:flex-row md:items-center md:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{invoice.invoiceNumber}</p>
                          <StatusPill value={invoice.status} />
                          {invoice.urgency ? (
                            <StatusPill value={invoice.urgency} />
                          ) : null}
                        </div>
                        <p className="text-sm text-[var(--muted-foreground)]">
                          Jatuh tempo: {formatDateTime(invoice.dueDate)}
                        </p>
                        <p className="text-sm text-[var(--muted-foreground)]">
                          Total: {formatCurrency(invoice.totalAmount)} • Terbayar:{" "}
                          {formatCurrency(invoice.paidAmount)} • Sisa:{" "}
                          {formatCurrency(invoice.outstandingAmount)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {invoice.xenditPaymentUrl ? (
                          <a
                            href={invoice.xenditPaymentUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Button>
                              <CreditCard className="h-4 w-4" />
                              Bayar Sekarang
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </a>
                        ) : (
                          <Button variant="secondary" disabled>
                            <CreditCard className="h-4 w-4" />
                            Link Belum Tersedia
                          </Button>
                        )}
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