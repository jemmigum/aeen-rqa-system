"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  CreditCard,
  RefreshCcw,
  Repeat2,
  Target,
  Wallet,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { getStudentHeatmapApi, getStudentMurajaahLogsApi } from "@/lib/api/murajaah";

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

type TahfizhItem = {
  id: string;
  surah: string;
  ayahFrom: number | null;
  ayahTo: number | null;
  rangeLabel: string;
  quality: string;
  note: string;
  teacher: string;
  className: string;
  updatedAt: string;
  sessionDate?: string;
};

type TahfizhResponse = {
  ok?: boolean;
  student?: {
    studentId: string;
    fullName: string;
  };
  summary?: {
    latestSetoran: string;
    nextTarget: string;
    quality: string;
    teacher: string;
    note: string;
    updatedAt: string;
    sessionDate?: string;
    totalLogs: number;
  };
  items?: TahfizhItem[];
  message?: string;
};

type PaymentItem = {
  id: string;
  amount: number;
  paymentDate: string;
  program: string;
  accessEndAt: string;
  accessLabel: string;
  status: string;
};

type PaymentResponse = {
  ok?: boolean;
  summary?: {
    totalPayments: number;
    latestProgram: string;
    latestAmount: number;
    latestPaymentDate: string;
    latestAccessEndAt: string;
    latestStatus: string;
  };
  items?: PaymentItem[];
  message?: string;
};

type MurajaahLogRecord = {
  id: string;
  page: number;
  durationMinutes: number;
  quality?: string;
  date: string;
  sourceType: string;
};

type StudentMurajaahHeatmapBundle = {
  totalMinutes: number;
  totalPagesTracked: number;
  cells: Array<{
    id: string;
    page: number;
    totalMinutes: number;
  }>;
};

type DashboardBundle = {
  profile: NonNullable<StudentMeResponse["profile"]> | null;
  tahfizh: TahfizhResponse | null;
  payments: PaymentResponse | null;
  heatmap: StudentMurajaahHeatmapBundle | null;
  murajaahLogs: MurajaahLogRecord[];
};

function parseDate(value?: string) {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateLabel(value?: string) {
  const date = parseDate(value);
  if (!date) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(date);
}

function formatCurrency(value?: number) {
  if (typeof value !== "number") return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getTahfizhStudyDate(
  item?: TahfizhItem | null,
  summary?: TahfizhResponse["summary"] | null,
) {
  return item?.sessionDate || summary?.sessionDate || "";
}

function getLatestMurajaahStudyDate(log?: MurajaahLogRecord | null) {
  return log?.date || "";
}

export default function SiswaPage() {
  const [bundle, setBundle] = useState<DashboardBundle>({
    profile: null,
    tahfizh: null,
    payments: null,
    heatmap: null,
    murajaahLogs: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const meResponse = await fetch("/api/auth/siswa/me", {
        cache: "no-store",
      });
      const meJson = (await meResponse.json()) as StudentMeResponse;

      if (!meResponse.ok || !meJson.ok || !meJson.profile?.studentId) {
        throw new Error(meJson.message || "Session siswa tidak ditemukan.");
      }

      const profile = meJson.profile;
      const studentId = profile.studentId;

      const [tahfizhResult, paymentResult, heatmapResult, murajaahLogsResult] =
        await Promise.allSettled([
          fetch("/api/siswa/tahfizh", { cache: "no-store" }).then(async (response) => {
            const json = (await response.json()) as TahfizhResponse;
            if (!response.ok || !json.ok) {
              throw new Error(json.message || "Gagal memuat tahfizh.");
            }
            return json;
          }),
          fetch("/api/siswa/payments", { cache: "no-store" }).then(async (response) => {
            const json = (await response.json()) as PaymentResponse;
            if (!response.ok || !json.ok) {
              throw new Error(json.message || "Gagal memuat pembayaran.");
            }
            return json;
          }),
          getStudentHeatmapApi(studentId).then((response) => response.data),
          getStudentMurajaahLogsApi(studentId).then((response) => response.items),
        ]);

      setBundle({
        profile,
        tahfizh: tahfizhResult.status === "fulfilled" ? tahfizhResult.value : null,
        payments: paymentResult.status === "fulfilled" ? paymentResult.value : null,
        heatmap: heatmapResult.status === "fulfilled" ? heatmapResult.value : null,
        murajaahLogs:
          murajaahLogsResult.status === "fulfilled" ? murajaahLogsResult.value : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat dashboard siswa.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const profile = bundle.profile;
  const tahfizhItems = bundle.tahfizh?.items || [];
  const tahfizhSummary = bundle.tahfizh?.summary || null;
  const paymentSummary = bundle.payments?.summary || null;
  const murajaahLogs = bundle.murajaahLogs || [];
  const heatmap = bundle.heatmap;

  const latestTahfizh = useMemo(() => {
    return [...tahfizhItems].sort((a, b) => {
      const aTime = parseDate(a.sessionDate || "")?.getTime() || 0;
      const bTime = parseDate(b.sessionDate || "")?.getTime() || 0;
      return bTime - aTime;
    })[0] || null;
  }, [tahfizhItems]);

  const latestMurajaah = useMemo(() => {
    return [...murajaahLogs].sort((a, b) => {
      const aTime = parseDate(a.date)?.getTime() || 0;
      const bTime = parseDate(b.date)?.getTime() || 0;
      return bTime - aTime;
    })[0] || null;
  }, [murajaahLogs]);

  const strongPages = useMemo(() => {
    return heatmap?.cells.filter((cell) => Number(cell.totalMinutes || 0) >= 121).length || 0;
  }, [heatmap]);

  const weakPages = useMemo(() => {
    return heatmap?.cells.filter((cell) => Number(cell.totalMinutes || 0) <= 20).length || 0;
  }, [heatmap]);

  const tahfizhStudyDate = getTahfizhStudyDate(latestTahfizh, tahfizhSummary);
  const murajaahStudyDate = getLatestMurajaahStudyDate(latestMurajaah);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Dashboard Saya"
          subtitle="Memuat ringkasan tahfizh, murajaah, dan pembayaran."
        />
        <LoadingState title="Memuat dashboard siswa" />
      </DashboardShell>
    );
  }

  if (error || !profile) {
    return (
      <DashboardShell>
        <Topbar
          title="Dashboard Saya"
          subtitle="Ringkasan utama siswa untuk tahfizh, murajaah, dan pembayaran."
        />
        <ErrorState
          title="Gagal memuat dashboard siswa"
          description={error || "Session siswa tidak ditemukan."}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Dashboard Saya"
        subtitle="Lihat posisi terakhir hafalan dan apa yang harus dilanjutkan berikutnya."
      />

      <div className="space-y-4">
        <div className="aeen-brand-panel aeen-premium-border rounded-[28px] p-5 shadow-[var(--shadow-brand)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-4xl">
              <div className="mb-2.5 inline-flex items-center rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                Dashboard Siswa
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[34px]">
                Assalamu’alaikum, {profile.fullName}
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
                Fokus hari ini: cek setoran terakhir, lihat murajaah terakhir, lalu lanjut ke target berikutnya.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  {profile.program || "-"}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  {profile.className || "-"}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  Setoran terakhir: {formatDateLabel(tahfizhStudyDate)}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  Murajaah terakhir: {formatDateLabel(murajaahStudyDate)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Link href="/siswa/tahfizh">
                <Button>
                  <BookOpen className="h-4 w-4" />
                  Lihat Tahfizh Saya
                </Button>
              </Link>
              <Link href="/siswa/murajaah">
                <Button variant="secondary">
                  <Repeat2 className="h-4 w-4" />
                  Lihat Murajaah Saya
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">Setoran Terakhir</p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {latestTahfizh?.rangeLabel || tahfizhSummary?.latestSetoran || "-"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {formatDateLabel(tahfizhStudyDate)}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <Repeat2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">Murajaah Terakhir</p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {latestMurajaah ? `Hal. ${latestMurajaah.page}` : "-"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {latestMurajaah
                      ? `${latestMurajaah.durationMinutes} menit • ${formatDateLabel(murajaahStudyDate)}`
                      : "-"}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">Target Berikutnya</p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {tahfizhSummary?.nextTarget || "-"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    Arah setor selanjutnya
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardBody className="py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[var(--muted-foreground)]">Status Akses</p>
                  <p className="text-base font-semibold text-[var(--foreground)]">
                    {paymentSummary?.latestStatus || profile.billingStatus || "-"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {paymentSummary?.latestPaymentDate
                      ? `Bayar terakhir ${formatDateLabel(paymentSummary.latestPaymentDate)}`
                      : "Belum ada histori pembayaran"}
                  </p>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Ringkasan Belajar"
              title="Posisi terakhir Anda"
              description="Supaya siswa langsung tahu apa yang terakhir terjadi."
            />
            <PremiumCardBody className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                    Tahfizh terakhir
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                    {latestTahfizh?.rangeLabel || tahfizhSummary?.latestSetoran || "-"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {formatDateLabel(tahfizhStudyDate)} • {tahfizhSummary?.teacher || latestTahfizh?.teacher || "-"}
                  </p>
                </div>

                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                    Murajaah terakhir
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                    {latestMurajaah ? `Halaman ${latestMurajaah.page}` : "-"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {latestMurajaah
                      ? `${latestMurajaah.durationMinutes} menit • ${formatDateLabel(murajaahStudyDate)}`
                      : "Belum ada murajaah"}
                  </p>
                </div>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Catatan guru terakhir
                </p>
                <p className="mt-2 text-[14px] leading-6 text-[var(--foreground)]">
                  {latestTahfizh?.note || tahfizhSummary?.note || "Belum ada catatan tambahan."}
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Fokus Hari Ini"
              title="Apa yang perlu dilakukan"
              description="Arah belajar sederhana dan mudah dipahami siswa."
            />
            <PremiumCardBody className="space-y-4">
              {weakPages > 0 ? (
                <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start gap-2 text-sm text-amber-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Ada {weakPages} halaman yang masih sangat lemah. Tambah murajaah rutin sambil menyiapkan target berikutnya.
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-start gap-2 text-sm text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Ritme belajar cukup baik. Pertahankan murajaah dan lanjut ke target berikutnya.
                    </span>
                  </div>
                </div>
              )}

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Target berikutnya
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {tahfizhSummary?.nextTarget || "-"}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                  <p className="text-xs text-[var(--muted-foreground)]">Halaman kuat</p>
                  <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                    {strongPages}
                  </p>
                </div>

                <div className="rounded-[18px] border border-slate-200 bg-white p-4">
                  <p className="text-xs text-[var(--muted-foreground)]">Total menit murajaah</p>
                  <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                    {heatmap?.totalMinutes || 0}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Link href="/siswa/tahfizh">
                  <Button className="w-full">
                    <BookOpen className="h-4 w-4" />
                    Buka Tahfizh
                  </Button>
                </Link>
                <Link href="/siswa/murajaah">
                  <Button variant="secondary" className="w-full">
                    <Repeat2 className="h-4 w-4" />
                    Buka Murajaah
                  </Button>
                </Link>
              </div>

              <Link href="/siswa/pembayaran">
                <Button variant="secondary" className="w-full">
                  <CreditCard className="h-4 w-4" />
                  Cek Pembayaran
                </Button>
              </Link>
            </PremiumCardBody>
          </PremiumCard>
        </div>
      </div>
    </DashboardShell>
  );
}