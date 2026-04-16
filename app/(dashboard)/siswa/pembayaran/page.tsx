"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  RefreshCcw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";

type PaymentItem = {
  id: string;
  studentId: string;
  fullName: string;
  amount: number;
  bank: string;
  billingPeriod: string;
  bonusDays: number;
  paymentDate: string;
  paymentMethod: string;
  periodStart: string;
  periodEnd: string;
  program: string;
  proofUrl: string;
  note: string;
  status: string;
  accessEndAt: string;
  updatedAt: string;
  accessLabel: string;
  source: {
    actorName: string;
    channel: string;
  };
};

type PaymentResponse = {
  ok?: boolean;
  student?: {
    studentId: string;
    fullName: string;
  };
  summary?: {
    totalPayments: number;
    latestProgram: string;
    latestAmount: number;
    latestPaymentDate: string;
    latestPeriodStart: string;
    latestPeriodEnd: string;
    latestAccessEndAt: string;
    latestStatus: string;
  };
  items?: PaymentItem[];
  message?: string;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatDate(value: string) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(date);
}

function getAccessTone(label: string) {
  const normalized = (label || "").toLowerCase();

  if (normalized.includes("aktif")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (normalized.includes("hampir")) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (normalized.includes("expired")) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }

  if (normalized.includes("review")) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

export default function SiswaPembayaranPage() {
  const [data, setData] = useState<PaymentResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/siswa/payments", {
        cache: "no-store",
      });

      const json = (await response.json()) as PaymentResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat histori pembayaran.");
      }

      setData(json);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat histori pembayaran.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const items = useMemo(() => data?.items ?? [], [data]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Pembayaran Saya"
          subtitle="Memuat histori pembayaran dan periode belajar siswa."
        />
        <LoadingState title="Memuat histori pembayaran" />
      </DashboardShell>
    );
  }

  if (error && !data) {
    return (
      <DashboardShell>
        <Topbar
          title="Pembayaran Saya"
          subtitle="Melihat histori pembayaran siswa secara read-only."
        />
        <ErrorState
          title="Gagal memuat pembayaran"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Pembayaran Saya"
        subtitle="Siswa bisa melihat histori pembayaran, periode belajar, dan masa aktif akses."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-brand)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-4xl">
              <div className="mb-2.5 inline-flex items-center rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                Payment History Viewer
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[34px]">
                Histori pembayaran siswa
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
                Lihat tanggal bayar, nominal, program, periode mulai-selesai,
                dan masa aktif hasil input admin.
              </p>
            </div>

            <Button variant="secondary" onClick={() => void loadData()}>
              <RefreshCcw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {error ? (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Total Histori"
            value={`${data?.summary?.totalPayments ?? 0}`}
            helper="Jumlah pembayaran tercatat"
            icon={<Wallet className="h-5 w-5" />}
          />
          <KpiCard
            title="Pembayaran Terakhir"
            value={formatCurrency(data?.summary?.latestAmount ?? 0)}
            helper={data?.summary?.latestProgram || "Belum ada data"}
            icon={<CreditCard className="h-5 w-5" />}
          />
          <KpiCard
            title="Status Akses"
            value={data?.summary?.latestStatus || "-"}
            helper="Status dari pembayaran terakhir"
            icon={<ShieldCheck className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Masa Aktif Sampai"
            value={formatDate(data?.summary?.latestAccessEndAt || "")}
            helper="Berdasarkan access end"
            icon={<CalendarDays className="h-5 w-5" />}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Ringkasan"
              title={data?.student?.fullName || "Siswa"}
              description={`Student ID: ${data?.student?.studentId || "-"}`}
            />
            <PremiumCardBody className="grid gap-3 md:grid-cols-2">
              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Pembayaran terakhir
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {formatCurrency(data?.summary?.latestAmount ?? 0)}
                </p>
                <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">
                  Dibayar: {formatDate(data?.summary?.latestPaymentDate || "")}
                </p>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Periode terakhir
                </p>
                <p className="mt-2 text-[15px] font-semibold text-[var(--foreground)]">
                  {formatDate(data?.summary?.latestPeriodStart || "")} –{" "}
                  {formatDate(data?.summary?.latestPeriodEnd || "")}
                </p>
                <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">
                  Status: {data?.summary?.latestStatus || "-"}
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Keterangan"
              title="Cara membaca histori"
              description="Setiap baris adalah satu transaksi pembayaran."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] p-4 text-sm text-[var(--foreground)]">
                <p className="font-semibold">Catatan</p>
                <p className="mt-2 text-[var(--muted-foreground)]">
                  Tabel di bawah menampilkan tanggal bayar, periode belajar,
                  akses sampai, status pembayaran, dan catatan admin bila ada.
                </p>
                <p className="mt-2 text-[var(--muted-foreground)]">
                  Urutan terbaru ada di paling atas.
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Histori"
            title="Riwayat pembayaran"
            description="Format tabel agar mudah dibaca saat histori semakin banyak."
          />
          <PremiumCardBody>
            {items.length ? (
              <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="min-w-[1180px] w-full border-collapse">
                    <thead className="bg-slate-50">
                      <tr className="border-b border-slate-200 text-left">
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Tanggal Bayar
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Program
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Jenis
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Nominal
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Periode Belajar
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Akses Sampai
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Status
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Bank / Metode
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Catatan
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Update
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {items.map((item, index) => (
                        <tr
                          key={item.id}
                          className={
                            index !== items.length - 1
                              ? "border-b border-slate-200"
                              : ""
                          }
                        >
                          <td className="px-4 py-4 align-top">
                            <div className="text-sm font-medium text-[var(--foreground)]">
                              {formatDate(item.paymentDate)}
                            </div>
                            <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                              ID: {item.studentId || "-"}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="text-sm font-semibold text-[var(--foreground)]">
                              {item.program || "-"}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-wrap gap-2">
                              {item.billingPeriod ? (
                                <StatusPill value={item.billingPeriod} />
                              ) : null}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="text-sm font-semibold text-[var(--foreground)]">
                              {formatCurrency(item.amount)}
                            </div>
                            {item.bonusDays ? (
                              <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                                Bonus {item.bonusDays} hari
                              </div>
                            ) : (
                              <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                                Bonus 0 hari
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="text-sm text-[var(--foreground)]">
                              {formatDate(item.periodStart)} –{" "}
                              {formatDate(item.periodEnd)}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="text-sm text-[var(--foreground)]">
                              {formatDate(item.accessEndAt)}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="flex flex-wrap gap-2">
                              {item.status ? <StatusPill value={item.status} /> : null}
                              <span
                                className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold ${getAccessTone(
                                  item.accessLabel,
                                )}`}
                              >
                                {item.accessLabel || "-"}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="text-sm text-[var(--foreground)]">
                              {item.bank || "-"}
                            </div>
                            <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                              {item.paymentMethod || "-"}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="max-w-[240px] text-sm text-[var(--foreground)]">
                              {item.note || "-"}
                            </div>
                          </td>

                          <td className="px-4 py-4 align-top">
                            <div className="text-sm text-[var(--foreground)]">
                              {formatDate(item.updatedAt)}
                            </div>
                            {item.source?.channel ? (
                              <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                                {item.source.channel}
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                Belum ada histori pembayaran untuk siswa ini.
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}