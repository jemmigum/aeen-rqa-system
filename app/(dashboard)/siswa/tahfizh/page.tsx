"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  RefreshCcw,
  Sparkles,
  Target,
  UserRound,
  CalendarDays,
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

function getStudyDate(item?: TahfizhItem | null, summary?: TahfizhResponse["summary"] | null) {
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

export default function SiswaTahfizhPage() {
  const [data, setData] = useState<TahfizhResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch("/api/siswa/tahfizh", {
        cache: "no-store",
      });

      const json = (await response.json()) as TahfizhResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal memuat data tahfizh.");
      }

      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data tahfizh.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const items = useMemo(() => {
    return [...(data?.items ?? [])].sort((a, b) => {
      const aTime = parseDisplayDate(a.sessionDate || a.updatedAt)?.getTime() || 0;
      const bTime = parseDisplayDate(b.sessionDate || b.updatedAt)?.getTime() || 0;
      return bTime - aTime;
    });
  }, [data]);

  const latestItem = items[0] || null;
  const nextTarget =
    data?.summary?.nextTarget || buildNextTargetLabel(latestItem);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Tahfizh Saya"
          subtitle="Memuat ringkasan dan histori tahfizh siswa."
        />
        <LoadingState title="Memuat tahfizh siswa" />
      </DashboardShell>
    );
  }

  if (error && !data) {
    return (
      <DashboardShell>
        <Topbar
          title="Tahfizh Saya"
          subtitle="Melihat hasil setoran tahfizh yang sudah diinput guru."
        />
        <ErrorState
          title="Gagal memuat tahfizh"
          description={error}
          onAction={() => void loadData()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Tahfizh Saya"
        subtitle="Lihat setoran terakhir, target berikutnya, dan histori tahfizh berdasarkan tanggal belajar."
      />

      <div className="space-y-5">
        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-5 shadow-[var(--shadow-brand)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-4xl">
              <div className="mb-2.5 inline-flex items-center rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                Tahfizh Progress Viewer
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight text-[var(--foreground)] sm:text-[34px]">
                Histori setoran tahfizh dari guru
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted-foreground)]">
                Yang ditampilkan di halaman ini adalah tanggal belajar nyata,
                bukan tanggal saat data diinput.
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
            title="Setoran Terakhir"
            value={latestItem?.rangeLabel || data?.summary?.latestSetoran || "-"}
            helper={`Tanggal belajar: ${formatStudyDate(
              getStudyDate(latestItem, data?.summary || null),
            )}`}
            icon={<BookOpen className="h-5 w-5" />}
          />
          <KpiCard
            title="Tanggal Terakhir"
            value={formatStudyDate(getStudyDate(latestItem, data?.summary || null))}
            helper="Tanggal belajar tahfizh terakhir"
            icon={<CalendarDays className="h-5 w-5" />}
          />
          <KpiCard
            title="Target Berikutnya"
            value={nextTarget || "-"}
            helper="Dihitung dari setoran terakhir"
            icon={<Target className="h-5 w-5" />}
            tone="success"
          />
          <KpiCard
            title="Total Histori"
            value={`${data?.summary?.totalLogs ?? items.length}`}
            helper="Jumlah log tahfizh"
            icon={<UserRound className="h-5 w-5" />}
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
                  Setoran terakhir
                </p>
                <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">
                  {latestItem?.rangeLabel || data?.summary?.latestSetoran || "-"}
                </p>
                <p className="mt-2 text-[13px] text-[var(--muted-foreground)]">
                  Tanggal belajar: {formatStudyDate(
                    getStudyDate(latestItem, data?.summary || null),
                  )}
                </p>
                <p className="mt-1 text-[13px] text-[var(--muted-foreground)]">
                  Guru: {latestItem?.teacher || data?.summary?.teacher || "-"}
                </p>
              </div>

              <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Catatan guru
                </p>
                <p className="mt-2 text-[14px] leading-6 text-[var(--foreground)]">
                  {latestItem?.note || data?.summary?.note || "-"}
                </p>
              </div>
            </PremiumCardBody>
          </PremiumCard>

          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Insight"
              title="Arah belajar"
              description="Supaya siswa cepat tahu fokus berikutnya."
            />
            <PremiumCardBody className="space-y-3">
              <div className="rounded-[18px] border border-[var(--border)] bg-[var(--muted)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                  Target Berikutnya
                </p>
                <p className="mt-2 text-xl font-semibold text-[var(--foreground)]">
                  {nextTarget || "-"}
                </p>
              </div>

              <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-start gap-2 text-sm text-emerald-700">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Jadikan catatan guru sebagai fokus perbaikan sebelum lanjut ke
                    target setoran berikutnya.
                  </span>
                </div>
              </div>

              <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Bila setoran terakhir sudah sampai akhir surah, target otomatis
                    pindah ke surah berikutnya.
                  </span>
                </div>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Histori"
            title="Histori tahfizh"
            description="Urutan terbaru berdasarkan tanggal belajar ada di paling atas."
          />
          <PremiumCardBody className="space-y-3">
            {items.length ? (
              items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[20px] border border-[var(--border)] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
                >
                  <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-semibold text-[var(--foreground)]">
                          {item.rangeLabel || "-"}
                        </p>
                        {item.quality ? <StatusPill value={item.quality} /> : null}
                      </div>

                      <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                        Guru: {item.teacher || "-"}
                        {item.className ? ` • ${item.className}` : ""}
                      </p>

                      <div className="mt-3 rounded-[14px] border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] text-[var(--muted-foreground)]">
                        {item.note || "Belum ada catatan tambahan."}
                      </div>
                    </div>

                    <div className="rounded-[18px] bg-[var(--muted)] px-3 py-2 text-[12px] text-[var(--muted-foreground)] xl:min-w-[220px]">
                      Tanggal belajar:{" "}
                      <span className="font-medium text-[var(--foreground)]">
                        {formatStudyDate(getStudyDate(item, null))}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                Belum ada histori tahfizh yang masuk dari guru.
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}