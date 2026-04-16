"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock3,
  RefreshCcw,
  Sparkles,
  TrendingUp,
  Wallet,
  CalendarDays,
  Target,
  Repeat,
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
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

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

type HeatmapResponse = {
  data?: {
    totalMinutes: number;
    totalPagesTracked: number;
    cells: {
      masteryLevel: string;
      totalMinutes: number;
      page: number;
    }[];
  };
};

type MurajaahLog = {
  id: string;
  page: number;
  durationMinutes: number;
  quality?: string;
  date: string;
  sourceType: string;
};

type PaymentSummaryResponse = {
  ok?: boolean;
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

const SURAH_AYAH_COUNT: Record<string, number> = {
  "Al-Fatihah": 7,
  "Al-Baqarah": 286,
  "Ali 'Imran": 200,
  "An-Nisa": 176,
  "Al-Ma'idah": 120,
  "Al-An'am": 165,
  "Al-A'raf": 206,
  "Al-Anfal": 75,
  "At-Taubah": 129,
  Yunus: 109,
  Hud: 123,
  Yusuf: 111,
  "Ar-Ra'd": 43,
  Ibrahim: 52,
  "Al-Hijr": 99,
  "An-Nahl": 128,
  "Al-Isra": 111,
  "Al-Kahf": 110,
  Maryam: 98,
  Taha: 135,
  "Al-Anbiya": 112,
  "Al-Hajj": 78,
  "Al-Mu'minun": 118,
  "An-Nur": 64,
  "Al-Furqan": 77,
  "Asy-Syu'ara": 227,
  "An-Naml": 93,
  "Al-Qasas": 88,
  "Al-'Ankabut": 69,
  "Ar-Rum": 60,
  Luqman: 34,
  "As-Sajdah": 30,
  "Al-Ahzab": 73,
  Saba: 54,
  Fatir: 45,
  Yasin: 83,
  "As-Saffat": 182,
  Sad: 88,
  "Az-Zumar": 75,
  Ghafir: 85,
  Fussilat: 54,
  "Asy-Syura": 53,
  "Az-Zukhruf": 89,
  "Ad-Dukhan": 59,
  "Al-Jasiyah": 37,
  "Al-Ahqaf": 35,
  Muhammad: 38,
  "Al-Fath": 29,
  "Al-Hujurat": 18,
  Qaf: 45,
  "Az-Zariyat": 60,
  "At-Tur": 49,
  "An-Najm": 62,
  "Al-Qamar": 55,
  "Ar-Rahman": 78,
  "Al-Waqi'ah": 96,
  "Al-Hadid": 29,
  "Al-Mujadilah": 22,
  "Al-Hasyr": 24,
  "Al-Mumtahanah": 13,
  "As-Saff": 14,
  "Al-Jumu'ah": 11,
  "Al-Munafiqun": 11,
  "At-Tagabun": 18,
  "At-Talaq": 12,
  "At-Tahrim": 12,
  "Al-Mulk": 30,
  "Al-Qalam": 52,
  "Al-Haqqah": 52,
  "Al-Ma'arij": 44,
  Nuh: 28,
  "Al-Jinn": 28,
  "Al-Muzzammil": 20,
  "Al-Muddassir": 56,
  "Al-Qiyamah": 40,
  "Al-Insan": 31,
  "Al-Mursalat": 50,
  "An-Naba": 40,
  "An-Nazi'at": 46,
  "'Abasa": 42,
  "At-Takwir": 29,
  "Al-Infitar": 19,
  "Al-Mutaffifin": 36,
  "Al-Insyiqaq": 25,
  "Al-Buruj": 22,
  "At-Tariq": 17,
  "Al-A'la": 19,
  "Al-Gasyiyah": 26,
  "Al-Fajr": 30,
  "Al-Balad": 20,
  "Asy-Syams": 15,
  "Al-Lail": 21,
  "Ad-Duha": 11,
  "Asy-Syarh": 8,
  "At-Tin": 8,
  "Al-'Alaq": 19,
  "Al-Qadr": 5,
  "Al-Bayyinah": 8,
  "Az-Zalzalah": 8,
  "Al-'Adiyat": 11,
  "Al-Qari'ah": 11,
  "At-Takasur": 8,
  "Al-'Asr": 3,
  "Al-Humazah": 9,
  "Al-Fil": 5,
  Quraisy: 4,
  "Al-Ma'un": 7,
  "Al-Kausar": 3,
  "Al-Kafirun": 6,
  "An-Nasr": 3,
  "Al-Lahab": 5,
  "Al-Ikhlas": 4,
  "Al-Falaq": 5,
  "An-Nas": 6,
};

const SURAH_ORDER = Object.keys(SURAH_AYAH_COUNT);

function parseDisplayDate(value: string) {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatStudyDate(value: string) {
  const date = parseDisplayDate(value);
  if (!date) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(date);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function getTahfizhDate(item?: TahfizhItem | null, summary?: TahfizhResponse["summary"] | null) {
  return item?.sessionDate || summary?.sessionDate || item?.updatedAt || summary?.updatedAt || "";
}

function buildNextTargetLabel(item?: TahfizhItem | null) {
  if (!item?.surah || !item.ayahTo) {
    return "-";
  }

  const maxAyah = SURAH_AYAH_COUNT[item.surah];
  if (!maxAyah) {
    return item.rangeLabel || "-";
  }

  if (item.ayahTo < maxAyah) {
    return `Lanjut ${item.surah} ayat ${item.ayahTo + 1}`;
  }

  const currentIndex = SURAH_ORDER.findIndex((surah) => surah === item.surah);
  const nextSurah = currentIndex >= 0 ? SURAH_ORDER[currentIndex + 1] : "";

  if (!nextSurah) {
    return `Selesaikan review ${item.surah}`;
  }

  return `Mulai ${nextSurah} ayat 1`;
}

export default function StudentDashboardPage() {
  const [profile, setProfile] = useState<StudentMeResponse["profile"] | null>(
    null,
  );
  const [heatmap, setHeatmap] = useState<HeatmapResponse["data"] | null>(null);
  const [logs, setLogs] = useState<MurajaahLog[]>([]);
  const [paymentSummary, setPaymentSummary] =
    useState<PaymentSummaryResponse["summary"] | null>(null);
  const [tahfizhData, setTahfizhData] = useState<TahfizhResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const meRes = await fetch("/api/auth/siswa/me", {
        cache: "no-store",
      });
      const meJson = (await meRes.json()) as StudentMeResponse;

      if (!meRes.ok || !meJson.ok || !meJson.profile?.studentId) {
        throw new Error(meJson.message || "Session siswa tidak ditemukan.");
      }

      setProfile(meJson.profile);

      const studentId = meJson.profile.studentId;

      const [heatmapRes, logsRes, paymentsRes, tahfizhRes] = await Promise.all([
        fetch(`/api/students/${studentId}/heatmap`, { cache: "no-store" }),
        fetch(`/api/students/${studentId}/murajaah`, { cache: "no-store" }),
        fetch("/api/siswa/payments", { cache: "no-store" }),
        fetch("/api/siswa/tahfizh", { cache: "no-store" }),
      ]);

      const heatmapJson = (await heatmapRes.json()) as HeatmapResponse;
      const logsJson = (await logsRes.json()) as { items?: MurajaahLog[] };
      const paymentsJson = (await paymentsRes.json()) as PaymentSummaryResponse;
      const tahfizhJson = (await tahfizhRes.json()) as TahfizhResponse;

      setHeatmap(heatmapJson.data || null);
      setLogs(logsJson.items || []);
      setPaymentSummary(paymentsJson.summary || null);
      setTahfizhData(tahfizhJson || null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat dashboard siswa",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const totalMutqin = useMemo(
    () =>
      heatmap?.cells?.filter((c) => Number(c.totalMinutes || 0) > 300).length ||
      0,
    [heatmap],
  );

  const totalLekat = useMemo(
    () =>
      heatmap?.cells?.filter((c) => {
        const minutes = Number(c.totalMinutes || 0);
        return minutes >= 121 && minutes <= 300;
      }).length || 0,
    [heatmap],
  );

  const totalKuat = useMemo(
    () =>
      heatmap?.cells?.filter((c) => {
        const minutes = Number(c.totalMinutes || 0);
        return minutes >= 61 && minutes <= 120;
      }).length || 0,
    [heatmap],
  );

  const totalLemah = useMemo(
    () =>
      heatmap?.cells?.filter((c) => Number(c.totalMinutes || 0) <= 60).length ||
      0,
    [heatmap],
  );

  const sortedMurajaahLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const aTime = parseDisplayDate(a.date)?.getTime() || 0;
      const bTime = parseDisplayDate(b.date)?.getTime() || 0;
      return bTime - aTime;
    });
  }, [logs]);

  const sortedTahfizhLogs = useMemo(() => {
    return [...(tahfizhData?.items || [])].sort((a, b) => {
      const aTime = parseDisplayDate(a.sessionDate || a.updatedAt)?.getTime() || 0;
      const bTime = parseDisplayDate(b.sessionDate || b.updatedAt)?.getTime() || 0;
      return bTime - aTime;
    });
  }, [tahfizhData]);

  const lastMurajaah = sortedMurajaahLogs[0];
  const lastTahfizh = sortedTahfizhLogs[0];

  const tahfizhTarget = useMemo(() => {
    return (
      tahfizhData?.summary?.nextTarget ||
      buildNextTargetLabel(lastTahfizh) ||
      "-"
    );
  }, [tahfizhData, lastTahfizh]);

  const dashboardStatus = useMemo(() => {
    if ((heatmap?.totalMinutes || 0) <= 0) {
      return {
        label: "Baru Mulai",
        helper: "Mulai bangun ritme murajaah harian",
        tone: "border-slate-200 bg-slate-50 text-slate-700",
      };
    }

    if (totalMutqin >= 5) {
      return {
        label: "Progres Bagus",
        helper: "Pertahankan kestabilan murajaah",
        tone: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    }

    if (totalLekat + totalMutqin >= 5) {
      return {
        label: "Sedang Naik",
        helper: "Tingkatkan halaman lekat jadi mutqin",
        tone: "border-amber-200 bg-amber-50 text-amber-700",
      };
    }

    return {
      label: "Perlu Konsistensi",
      helper: "Tambah menit murajaah secara teratur",
      tone: "border-rose-200 bg-rose-50 text-rose-700",
    };
  }, [heatmap, totalLekat, totalMutqin]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Dashboard Saya"
          subtitle="Memuat ringkasan hafalan, murajaah, dan pembayaran siswa."
        />
        <LoadingState title="Memuat dashboard siswa" />
      </DashboardShell>
    );
  }

  if (error && !profile) {
    return (
      <DashboardShell>
        <Topbar
          title="Dashboard Saya"
          subtitle="Ringkasan hafalan, murajaah, dan status belajar siswa."
        />
        <ErrorState
          title="Gagal memuat dashboard"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Dashboard Saya"
        subtitle="Ringkasan hafalan, murajaah, dan status belajar siswa."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-brand)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-4xl">
              <div className="mb-2.5 inline-flex items-center rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                Student Command Center
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[34px]">
                Assalamu’alaikum, {profile?.fullName || "Siswa"}
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
                Fokus utama Anda hari ini: lihat setoran terakhir, cek murajaah
                terakhir, lalu lanjut ke target berikutnya.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {profile?.program ? (
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                    {profile.program}
                  </span>
                ) : null}

                {profile?.className ? (
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                    {profile.className}
                  </span>
                ) : null}

                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  Setoran terakhir: {formatStudyDate(getTahfizhDate(lastTahfizh, tahfizhData?.summary || null))}
                </span>

                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  Murajaah terakhir: {formatStudyDate(lastMurajaah?.date || "")}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadData()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Button onClick={() => (window.location.href = "/siswa/tahfizh")}>
                <Target className="h-4 w-4" />
                Buka Tahfizh
              </Button>
              <Button
                variant="secondary"
                onClick={() => (window.location.href = "/siswa/murajaah")}
              >
                <Repeat className="h-4 w-4" />
                Buka Murajaah
              </Button>
            </div>
          </div>
        </div>

        {error ? (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Setoran Terakhir"
            value={lastTahfizh?.rangeLabel || tahfizhData?.summary?.latestSetoran || "-"}
            helper={`Tanggal belajar: ${formatStudyDate(
              getTahfizhDate(lastTahfizh, tahfizhData?.summary || null),
            )}`}
            icon={<BookOpen className="h-5 w-5" />}
          />
          <KpiCard
            title="Murajaah Terakhir"
            value={lastMurajaah ? `Hal. ${lastMurajaah.page}` : "-"}
            helper={
              lastMurajaah
                ? `${lastMurajaah.durationMinutes} menit • ${formatStudyDate(lastMurajaah.date)}`
                : "Belum ada data"
            }
            icon={<Clock3 className="h-5 w-5" />}
          />
          <KpiCard
            title="Target Berikutnya"
            value={tahfizhTarget}
            helper="Arah setor tahfizh selanjutnya"
            icon={<Target className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Status Akses"
            value={paymentSummary?.latestStatus || profile?.memberStatus || "-"}
            helper={
              paymentSummary?.latestPaymentDate
                ? `Bayar terakhir ${formatStudyDate(paymentSummary.latestPaymentDate)}`
                : "Belum ada histori pembayaran"
            }
            icon={<Wallet className="h-5 w-5" />}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Ringkasan Belajar"
              title="Apa yang terakhir terjadi"
              description="Supaya siswa langsung tahu posisi terakhirnya."
            />
            <PremiumCardBody className="space-y-4">
              <div
                className={`rounded-[22px] border px-4 py-4 ${dashboardStatus.tone}`}
              >
                <p className="text-sm font-semibold">{dashboardStatus.label}</p>
                <p className="mt-1 text-sm opacity-90">{dashboardStatus.helper}</p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                    Tahfizh Terakhir
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                    {lastTahfizh?.rangeLabel || "-"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {formatStudyDate(
                      getTahfizhDate(lastTahfizh, tahfizhData?.summary || null),
                    )}{" "}
                    • {lastTahfizh?.teacher || tahfizhData?.summary?.teacher || "-"}
                  </p>
                </div>

                <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                    Murajaah Terakhir
                  </p>
                  <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                    {lastMurajaah ? `Halaman ${lastMurajaah.page}` : "-"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {lastMurajaah
                      ? `${lastMurajaah.durationMinutes} menit • ${formatStudyDate(
                          lastMurajaah.date,
                        )}`
                      : "Belum ada murajaah"}
                  </p>
                </div>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Catatan Guru Terakhir
                </p>
                <p className="mt-2 text-[14px] leading-6 text-[var(--foreground)]">
                  {lastTahfizh?.note || tahfizhData?.summary?.note || "Belum ada catatan tambahan."}
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Distribusi & Aksi"
              title="Kekuatan halaman"
              description="Ringkasan heatmap dan tindakan cepat."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-600">Lemah</span>
                  <span className="text-lg font-semibold text-slate-800">
                    {totalLemah}
                  </span>
                </div>
              </div>

              <div className="rounded-[18px] border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-amber-700">Kuat</span>
                  <span className="text-lg font-semibold text-amber-800">
                    {totalKuat}
                  </span>
                </div>
              </div>

              <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-emerald-700">Lekat</span>
                  <span className="text-lg font-semibold text-emerald-800">
                    {totalLekat}
                  </span>
                </div>
              </div>

              <div className="rounded-[18px] border border-sky-200 bg-sky-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-sky-700">Mutqin</span>
                  <span className="text-lg font-semibold text-sky-800">
                    {totalMutqin}
                  </span>
                </div>
              </div>

              <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Fokus Hari Ini
                </p>

                {totalMutqin < 3 ? (
                  <div className="mt-3 flex items-start gap-2 text-sm text-amber-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Tambah murajaah di halaman yang masih lemah, lalu siapkan
                      setoran berikutnya: <span className="font-semibold">{tahfizhTarget}</span>
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 flex items-start gap-2 text-sm text-emerald-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Progres sudah baik. Jaga ritme dan lanjut ke target:
                      <span className="ml-1 font-semibold">{tahfizhTarget}</span>
                    </span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Button
                    onClick={() => (window.location.href = "/siswa/tahfizh")}
                  >
                    <TrendingUp className="h-4 w-4" />
                    Tahfizh
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => (window.location.href = "/siswa/murajaah")}
                  >
                    <Sparkles className="h-4 w-4" />
                    Murajaah
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => (window.location.href = "/siswa/pembayaran")}
                  >
                    <CalendarDays className="h-4 w-4" />
                    Pembayaran
                  </Button>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>
      </div>
    </DashboardShell>
  );
}