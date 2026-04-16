"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  CalendarDays,
  CreditCard,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import {
  PremiumTable,
  PremiumTableCell,
  PremiumTableRow,
} from "@/components/data-table/premium-table";
import { StatusPill } from "@/components/data-table/status-pill";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { MetricDelta } from "@/components/admin/dashboard/metric-delta";
import { PerformanceBar } from "@/components/admin/dashboard/performance-bar";
import { classes, invoices, students } from "@/lib/mock/data";
import { getAdminSessionMonitoringApi } from "@/lib/api/session-monitoring";
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatShortDate,
} from "@/lib/formatters";
import {
  getAlertToneClass,
  getInvoicePreviewStatus,
  getInvoiceProgram,
} from "@/lib/admin-dashboard-helpers";
import type {
  ReportingAlertItem,
  SessionMonitoringDashboardPayload,
  SessionMonitoringRow,
  TeacherMonitoringRow,
} from "@/types/session-monitoring";

export default function AdminPage() {
  const [monitoring, setMonitoring] =
    useState<SessionMonitoringDashboardPayload | null>(null);
  const [source, setSource] = useState("unknown");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMonitoring = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getAdminSessionMonitoringApi();
      setMonitoring(response.data);
      setSource(response.source);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat admin command center",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMonitoring();
  }, [loadMonitoring]);

  const topSessions = useMemo(() => {
    return (
      monitoring?.sessions
        .filter((item) => item.healthLevel !== "Sehat")
        .slice(0, 5) || []
    );
  }, [monitoring]);

  const topAlerts = useMemo(() => {
    return monitoring?.alerts.slice(0, 3) || [];
  }, [monitoring]);

  const topTeachers = useMemo(() => {
    return (
      monitoring?.teachers
        .slice()
        .sort((a, b) => b.totalHonorUnitsEligible - a.totalHonorUnitsEligible)
        .slice(0, 4) || []
    );
  }, [monitoring]);

  const overdueInvoices = useMemo(
    () => invoices.filter((invoice) => invoice.status === "overdue").length,
    [],
  );

  const collectionAmount = useMemo(
    () => invoices.reduce((acc, invoice) => acc + invoice.paidAmount, 0),
    [],
  );

  const outstandingAmount = useMemo(
    () => invoices.reduce((acc, invoice) => acc + invoice.outstandingAmount, 0),
    [],
  );

  const totalInvoiceAmount = useMemo(
    () => invoices.reduce((acc, invoice) => acc + invoice.totalAmount, 0),
    [],
  );

  const collectionRate = useMemo(() => {
    if (!totalInvoiceAmount) return 0;
    return Math.round((collectionAmount / totalInvoiceAmount) * 100);
  }, [collectionAmount, totalInvoiceAmount]);

  const latePercent = useMemo(() => {
    if (!monitoring || monitoring.summary.totalSessions === 0) return 0;
    return Math.round(
      (monitoring.summary.lateSessions / monitoring.summary.totalSessions) * 100,
    );
  }, [monitoring]);

  const missingPercent = useMemo(() => {
    if (!monitoring || monitoring.summary.totalSessions === 0) return 0;
    return Math.round(
      (monitoring.summary.missingSessions / monitoring.summary.totalSessions) * 100,
    );
  }, [monitoring]);

  const onTimePercent = useMemo(() => {
    if (!monitoring || monitoring.summary.totalSessions === 0) return 0;
    return Math.round(
      (monitoring.summary.onTimeSessions / monitoring.summary.totalSessions) * 100,
    );
  }, [monitoring]);

  const executiveText = useMemo(() => {
    if (!monitoring) {
      return "Memuat executive snapshot operasional hari ini...";
    }

    const criticalAlerts = monitoring.alerts.filter(
      (item) => item.severity === "danger",
    ).length;

    return `Ada ${criticalAlerts} alert kritis, ${monitoring.summary.missingSessions} sesi belum masuk, dan ${monitoring.summary.honorPendingSessions} sesi honor masih pending. Fokus utama admin hari ini tetap di session discipline, invoice follow-up, dan kualitas tindak lanjut kelas.`;
  }, [monitoring]);

  const performanceCards = useMemo(() => {
    if (!monitoring) return [];

    return [
      {
        label: "Delivered",
        value: formatNumber(monitoring.summary.totalSessions),
        helper: `${onTimePercent}% on time`,
        tone: "positive" as const,
      },
      {
        label: "Opened",
        value: formatNumber(monitoring.summary.submittedSessions),
        helper: `${formatNumber(monitoring.summary.lateSessions)} late`,
        tone: "warning" as const,
      },
      {
        label: "Clicked",
        value: formatNumber(monitoring.summary.totalPresentStudents),
        helper: `${formatNumber(monitoring.summary.totalPresentNoSetoran)} no setoran`,
        tone: "positive" as const,
      },
      {
        label: "Subscribe",
        value: formatNumber(monitoring.summary.honorEligibleSessions),
        helper: `${formatNumber(monitoring.summary.honorPendingSessions)} pending`,
        tone: "danger" as const,
      },
    ];
  }, [monitoring, onTimePercent]);

  const performanceBars = useMemo(() => {
    if (!monitoring) return [];

    const totalSessions = Math.max(monitoring.summary.totalSessions, 1);

    return [
      {
        label: "On time",
        value: `${onTimePercent}%`,
        percent: onTimePercent,
        tone: "default" as const,
      },
      {
        label: "Submitted",
        value: `${Math.round(
          (monitoring.summary.submittedSessions / totalSessions) * 100,
        )}%`,
        percent: Math.round(
          (monitoring.summary.submittedSessions / totalSessions) * 100,
        ),
        tone: "warning" as const,
      },
      {
        label: "Honor ready",
        value: `${Math.round(
          (monitoring.summary.honorEligibleSessions / totalSessions) * 100,
        )}%`,
        percent: Math.round(
          (monitoring.summary.honorEligibleSessions / totalSessions) * 100,
        ),
        tone: "accent" as const,
      },
      {
        label: "Late",
        value: `${latePercent}%`,
        percent: latePercent,
        tone: "default" as const,
      },
      {
        label: "Missing",
        value: `${missingPercent}%`,
        percent: missingPercent,
        tone: "danger" as const,
      },
    ];
  }, [monitoring, latePercent, missingPercent, onTimePercent]);

  const agendaDays = useMemo(() => {
    const base = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(base);
      date.setDate(base.getDate() + index);

      return {
        day: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date),
        date: new Intl.DateTimeFormat("id-ID", { day: "numeric" }).format(date),
        active: index === 3,
      };
    });
  }, []);

  const agendaItems = useMemo(() => {
    if (!monitoring) return [];

    const items = topAlerts.map((alert, index) => ({
      id: alert.id,
      title: alert.title,
      description: alert.description,
      date: index === 0 ? "Hari ini" : index === 1 ? "Besok" : "Lusa",
      time: alert.severity === "danger" ? "08.00 WIB" : "13.00 WIB",
      tone:
        alert.severity === "danger"
          ? "yellow"
          : alert.severity === "warning"
            ? "pink"
            : "mint",
    }));

    if (items.length) {
      return items;
    }

    return [
      {
        id: "agenda-safe",
        title: "Tidak ada alert operasional kritis",
        description: "Queue reminder dan monitoring sesi relatif aman.",
        date: "Hari ini",
        time: "09.00 WIB",
        tone: "mint",
      },
    ];
  }, [monitoring, topAlerts]);

  const priorityBlocks = useMemo(() => {
    if (!monitoring) return [];

    return [
      {
        label: "Students",
        value: formatNumber(students.length),
        helper: "Preview roster aktif yang sudah tersedia",
        icon: <Users className="h-5 w-5" />,
      },
      {
        label: "Classes",
        value: formatNumber(classes.length),
        helper: "Basis kelas existing yang terhubung ke alur admin",
        icon: <BookOpen className="h-5 w-5" />,
      },
      {
        label: "Invoices",
        value: formatNumber(invoices.length),
        helper: `${overdueInvoices} overdue perlu follow-up`,
        icon: <CreditCard className="h-5 w-5" />,
      },
      {
        label: "Alerts",
        value: formatNumber(monitoring.alerts.length),
        helper: "Sumber tindakan harian admin",
        icon: <BellRing className="h-5 w-5" />,
      },
    ];
  }, [monitoring, overdueInvoices]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Admin Command Center"
          subtitle="Memuat ringkasan operasional AEEN."
        />
        <LoadingState title="Memuat admin command center" />
      </DashboardShell>
    );
  }

  if (error || !monitoring) {
    return (
      <DashboardShell>
        <Topbar
          title="Admin Command Center"
          subtitle="Pantau kesehatan kelas, laporan sesi, dan pembayaran dari satu dashboard."
        />
        <ErrorState
          title="Gagal memuat admin command center"
          description={error || "Data monitoring belum tersedia."}
          onAction={() => void loadMonitoring()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Admin Command Center"
        subtitle={`Dashboard premium untuk memantau session engine, pembayaran, kualitas kelas, dan honor guru. Source data: ${source}.`}
      />

      <div className="space-y-4">
        <section className="relative overflow-hidden rounded-[34px] border border-[rgba(196,222,171,0.52)] bg-[linear-gradient(135deg,rgba(239,247,232,0.92)_0%,rgba(255,255,255,0.92)_34%,rgba(227,240,216,0.94)_100%)] p-5 shadow-[0_30px_80px_rgba(126,157,92,0.18)] sm:p-6">
          <div className="absolute inset-y-0 right-0 hidden w-[46%] bg-[radial-gradient(circle_at_center,rgba(176,210,137,0.28),rgba(255,255,255,0)_62%)] lg:block" />
          <div className="absolute -bottom-16 right-10 h-56 w-56 rounded-full bg-[rgba(187,219,146,0.18)] blur-3xl" />

          <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-3 inline-flex h-8 items-center gap-2 rounded-full border border-[rgba(37,134,154,0.16)] bg-white/80 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--brand-primary-strong)]">
                <Sparkles className="h-3.5 w-3.5" />
                Executive Overview
              </div>

              <h2 className="max-w-2xl text-[30px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[36px]">
                Dashboard yang terasa premium, tapi tetap menempel ke alur AEEN yang sekarang.
              </h2>
              <p className="mt-3 max-w-2xl text-[14px] leading-7 text-[var(--muted-foreground)]">
                {executiveText}
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link href="/admin/session-reports">
                <Button variant="secondary">
                  Session Reports
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/admin/invoice">
                <Button variant="secondary">Invoice Desk</Button>
              </Link>
              <Link href="/admin/reminders">
                <Button>Reminder Center</Button>
              </Link>
            </div>
          </div>

          <div className="relative mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {priorityBlocks.map((item) => (
              <div
                key={item.label}
                className="rounded-[24px] border border-white/70 bg-white/84 p-4 shadow-[0_16px_34px_rgba(15,23,42,0.06)] backdrop-blur-xl"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-[16px] bg-[rgba(37,134,154,0.1)] text-[var(--brand-primary-strong)]">
                  {item.icon}
                </div>
                <p className="mt-4 text-[13px] text-[var(--muted-foreground)]">
                  {item.label}
                </p>
                <h3 className="mt-1.5 text-[30px] font-semibold tracking-tight leading-none">
                  {item.value}
                </h3>
                <p className="mt-2 text-[12px] leading-5 text-[var(--muted-foreground)]">
                  {item.helper}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <PremiumCard className="overflow-hidden border-white/70 bg-[rgba(255,255,255,0.88)]">
            <PremiumCardBody className="p-0">
              <div className="border-b border-[var(--border)] px-5 py-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--foreground)]">
                      Performance Over Time
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                      Snapshot ringkas dari session monitoring dan pembayaran aktif.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <MetricDelta label="Live" />
                    <MetricDelta
                      label={`${monitoring.alerts.length} alerts`}
                      tone={monitoring.alerts.length > 0 ? "warning" : "positive"}
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 border-b border-[var(--border)] px-5 py-4 md:grid-cols-4">
                {performanceCards.map((item) => (
                  <div key={item.label} className="rounded-[18px] bg-[var(--muted-2)] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12px] text-[var(--muted-foreground)]">
                        {item.label}
                      </p>
                      <MetricDelta
                        label={item.helper}
                        tone={item.tone === "danger" ? "danger" : item.tone}
                      />
                    </div>
                    <p className="mt-3 text-[28px] font-semibold tracking-tight leading-none text-[var(--foreground)]">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 px-5 py-5 md:grid-cols-[1.02fr_0.98fr]">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--foreground)]">
                    Campaign Performance
                  </p>
                  <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                    Rasio disiplin laporan, readiness honor, dan potensi bottleneck.
                  </p>

                  <div className="mt-5 grid grid-cols-5 gap-3">
                    {performanceBars.map((item) => (
                      <PerformanceBar
                        key={item.label}
                        label={item.label}
                        value={item.value}
                        percent={item.percent}
                        tone={item.tone}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-[24px] border border-[var(--border)] bg-[linear-gradient(180deg,#ffffff_0%,#f6f9fb_100%)] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[12px] text-[var(--muted-foreground)]">
                          Collection Snapshot
                        </p>
                        <p className="mt-1 text-[26px] font-semibold tracking-tight text-[var(--foreground)]">
                          {formatCompactCurrency(collectionAmount)}
                        </p>
                      </div>
                      <MetricDelta label={`${collectionRate}% collected`} />
                    </div>
                    <p className="mt-2 text-[13px] leading-6 text-[var(--muted-foreground)]">
                      Outstanding saat ini {formatCompactCurrency(outstandingAmount)} dari{" "}
                      {formatCompactCurrency(totalInvoiceAmount)} total tagihan.
                    </p>
                  </div>

                  <div className="rounded-[24px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(37,134,154,0.08),rgba(255,255,255,0.94))] p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-[16px] bg-white text-[var(--brand-primary-strong)] shadow-[0_10px_22px_rgba(15,23,42,0.06)]">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-[var(--foreground)]">
                          Insight operasional
                        </p>
                        <p className="mt-1 text-[13px] leading-6 text-[var(--muted-foreground)]">
                          On-time rate {onTimePercent}% dan overdue invoice {overdueInvoices} item.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {topTeachers.length ? (
                      topTeachers.map((teacher: TeacherMonitoringRow) => (
                        <div
                          key={teacher.teacherId}
                          className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                        >
                          <p className="text-[13px] font-semibold text-[var(--foreground)]">
                            {teacher.teacherName}
                          </p>
                          <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                            Compliance {teacher.reportingComplianceRate}% • On time{" "}
                            {teacher.onTimeRate}%
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <StatusPill value={teacher.healthLevel} />
                            <StatusPill
                              value={
                                teacher.totalHonorPendingSessions > 0
                                  ? "Honor Pending"
                                  : "Honor Clean"
                              }
                            />
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-[20px] border border-dashed border-[var(--border)] bg-white p-4 text-sm text-[var(--muted-foreground)] sm:col-span-2">
                        Belum ada leaderboard guru yang bisa ditampilkan.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard className="overflow-hidden border-white/70 bg-[rgba(255,255,255,0.88)]">
            <PremiumCardBody className="p-0">
              <div className="border-b border-[var(--border)] px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--foreground)]">
                      Schedule Campaign
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                      Agenda follow-up admin untuk sesi, invoice, dan alert penting.
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
                    <CalendarDays className="h-5 w-5" />
                  </div>
                </div>
              </div>

              <div className="px-5 py-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
                  Minggu Ini
                </p>
                <div className="mt-3 grid grid-cols-7 gap-2">
                  {agendaDays.map((item) => (
                    <div
                      key={`${item.day}-${item.date}`}
                      className={`rounded-[18px] border px-2 py-3 text-center ${
                        item.active
                          ? "border-[rgba(200,141,255,0.28)] bg-[rgba(245,235,255,0.92)]"
                          : "border-[var(--border)] bg-[var(--muted-2)]"
                      }`}
                    >
                      <p className="text-[11px] text-[var(--muted-foreground)]">{item.day}</p>
                      <p className="mt-1 text-[15px] font-semibold text-[var(--foreground)]">
                        {item.date}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-3">
                  {agendaItems.map((item) => {
                    const toneClass =
                      item.tone === "yellow"
                        ? "border-yellow-200 bg-[linear-gradient(135deg,rgba(254,240,138,0.96),rgba(255,245,186,0.92))]"
                        : item.tone === "pink"
                          ? "border-pink-200 bg-[linear-gradient(135deg,rgba(251,207,232,0.96),rgba(243,232,255,0.94))]"
                          : "border-emerald-200 bg-[linear-gradient(135deg,rgba(209,250,229,0.92),rgba(236,253,245,0.96))]";

                    return (
                      <div
                        key={item.id}
                        className={`rounded-[22px] border p-4 shadow-[0_12px_24px_rgba(15,23,42,0.05)] ${toneClass}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-semibold text-[var(--foreground)]">
                              {item.title}
                            </p>
                            <p className="mt-1.5 text-[13px] leading-6 text-[rgba(15,23,42,0.7)]">
                              {item.description}
                            </p>
                          </div>
                          <div className="rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--foreground)]">
                            {item.date}
                          </div>
                        </div>
                        <p className="mt-3 text-[12px] font-medium text-[rgba(15,23,42,0.64)]">
                          {item.time}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.06fr_0.94fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Priority Table"
              title="Session reports yang paling perlu perhatian"
              description="Sesi non-sehat ditampilkan lebih ringkas agar admin bisa ambil tindakan cepat."
              action={
                <Link href="/admin/session-reports">
                  <Button variant="secondary">Buka semua</Button>
                </Link>
              }
            />
            <PremiumCardBody className="pt-0">
              <PremiumTable
                headers={[
                  "Kelas",
                  "Guru",
                  "Discipline",
                  "Health",
                  "Insight",
                  "Aksi",
                ]}
                className="border-0"
              >
                {topSessions.length ? (
                  topSessions.map((item: SessionMonitoringRow) => (
                    <PremiumTableRow key={item.id}>
                      <PremiumTableCell>
                        <div>
                          <p className="font-semibold text-[var(--foreground)]">
                            {item.className}
                          </p>
                          <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                            {item.scheduledDate} • {item.scheduledTime}
                          </p>
                        </div>
                      </PremiumTableCell>
                      <PremiumTableCell>{item.teacherName}</PremiumTableCell>
                      <PremiumTableCell>
                        <StatusPill value={item.reportDisciplineStatus} />
                      </PremiumTableCell>
                      <PremiumTableCell>
                        <StatusPill value={item.healthLevel} />
                      </PremiumTableCell>
                      <PremiumTableCell>
                        <p className="max-w-[240px] text-sm leading-6 text-[var(--muted-foreground)]">
                          {item.primaryReason}
                        </p>
                      </PremiumTableCell>
                      <PremiumTableCell>
                        <Link href={`/admin/session-reports/${item.id}`}>
                          <Button size="sm" variant="secondary">
                            Detail
                          </Button>
                        </Link>
                      </PremiumTableCell>
                    </PremiumTableRow>
                  ))
                ) : (
                  <PremiumTableRow>
                    <PremiumTableCell className="py-10 text-center" colSpan={6}>
                      <p className="text-sm text-[var(--muted-foreground)]">
                        Belum ada sesi yang perlu perhatian.
                      </p>
                    </PremiumTableCell>
                  </PremiumTableRow>
                )}
              </PremiumTable>
            </PremiumCardBody>
          </PremiumCard>

          <div className="space-y-4">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Collection Block"
                title="Invoice terbaru"
                description="Preview tagihan yang paling relevan untuk follow-up cepat."
                action={
                  <Link href="/admin/invoice">
                    <Button variant="secondary">Invoice Desk</Button>
                  </Link>
                }
              />
              <PremiumCardBody className="space-y-3">
                {invoices.slice(0, 3).map((invoice) => (
                  <div
                    key={invoice.id}
                    className="rounded-[22px] border border-[var(--border)] bg-[var(--muted-2)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[var(--foreground)]">
                          {invoice.studentName}
                        </p>
                        <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                          {getInvoiceProgram(invoice)} • Jatuh tempo {formatShortDate(invoice.dueDate)}
                        </p>
                      </div>
                      <StatusPill value={getInvoicePreviewStatus(invoice)} />
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[12px] text-[var(--muted-foreground)]">
                          Outstanding
                        </p>
                        <p className="mt-1 text-[20px] font-semibold tracking-tight text-[var(--foreground)]">
                          {formatCurrency(invoice.outstandingAmount)}
                        </p>
                      </div>
                      <p className="text-[12px] text-[var(--muted-foreground)]">
                        {invoice.invoiceNumber}
                      </p>
                    </div>
                  </div>
                ))}
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Quick Summary"
                title="Blok insight yang paling terasa"
                description="Ringkas, padat, dan tetap nyambung ke operasi harian."
              />
              <PremiumCardBody className="grid gap-3">
                <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                  <p className="text-[12px] text-[var(--muted-foreground)]">
                    Honor Pending Units
                  </p>
                  <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[var(--foreground)]">
                    {formatNumber(
                      topTeachers.reduce(
                        (acc, teacher) => acc + teacher.totalHonorUnitsPending,
                        0,
                      ),
                    )}
                  </p>
                </div>

                <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                  <p className="text-[12px] text-[var(--muted-foreground)]">
                    Present Students
                  </p>
                  <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[var(--foreground)]">
                    {formatNumber(monitoring.summary.totalPresentStudents)}
                  </p>
                </div>

                <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                  <p className="text-[12px] text-[var(--muted-foreground)]">
                    Absent Students
                  </p>
                  <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[var(--foreground)]">
                    {formatNumber(monitoring.summary.totalAbsentStudents)}
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          {topAlerts.length ? (
            topAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-[26px] border p-4 shadow-[0_16px_36px_rgba(15,23,42,0.05)] ${getAlertToneClass(
                  alert.severity,
                )}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[rgba(15,23,42,0.58)]">
                    Alert Snapshot
                  </p>
                  <StatusPill value={alert.severity} />
                </div>
                <h3 className="mt-3 text-[18px] font-semibold tracking-tight text-[var(--foreground)]">
                  {alert.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-[rgba(15,23,42,0.72)]">
                  {alert.description}
                </p>
              </div>
            ))
          ) : (
            <div className="rounded-[26px] border border-[var(--border)] bg-white p-4 text-sm text-[var(--muted-foreground)] shadow-[0_16px_36px_rgba(15,23,42,0.05)] xl:col-span-3">
              Belum ada alert aktif. Area ini akan tetap dipakai untuk snapshot prioritas operasional saat data muncul.
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}