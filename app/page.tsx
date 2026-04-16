import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Users,
  BellRing,
  LayoutDashboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Data siswa lebih rapi",
    description:
      "Kelola pendaftaran, kelas, guru, status aktif, dan histori siswa dalam satu sistem yang tertata.",
    icon: Users,
  },
  {
    title: "Jadwal & Zoom lebih jelas",
    description:
      "Siswa tahu kapan mulai, kapan kelas berikutnya, dan kapan link Zoom muncul tanpa bergantung penuh pada grup chat.",
    icon: CalendarDays,
  },
  {
    title: "Tahfizh & murajaah menyatu",
    description:
      "Guru mengisi kehadiran, setoran, dan murajaah dalam alur yang lebih ringkas dan tidak tercecer.",
    icon: BookOpen,
  },
  {
    title: "SPP lebih terkontrol",
    description:
      "Invoice, due date, unpaid status, dan risiko regroup bisa dibaca lebih cepat oleh admin.",
    icon: CreditCard,
  },
];

const proofs = [
  "Admin Command Center",
  "Teacher Workflow",
  "Parent Awareness Portal",
  "SaaS-ready foundation",
];

const steps = [
  "Siswa daftar dan pilih program",
  "Siswa pilih slot kelas yang tersedia",
  "Status berubah menjadi menunggu kelas pertama",
  "Siswa hadir pertama lalu status aktif",
  "Invoice berikutnya mengikuti tanggal mulai belajar",
  "Reminder H-1, T-15, dan unpaid bisa dijalankan lebih tertib",
];

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <section className="relative overflow-hidden">
        <div className="aeen-grid-bg absolute inset-0 opacity-70" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-24">
          <div className="grid items-center gap-10 xl:grid-cols-[1.02fr_0.98fr]">
            <div>
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <div className="rounded-full border border-[rgba(37,134,154,0.22)] bg-[rgba(37,134,154,0.12)] px-4 py-2 text-sm font-medium text-[var(--brand-primary-strong)]">
                  AEEN Sales Page Mobile Optimized
                </div>
                <div className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--muted-foreground)]">
                  Website Aplikasi Operasional Siswa
                </div>
              </div>

              <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-[var(--foreground)] sm:text-5xl lg:text-6xl">
                Website aplikasi siswa yang membantu admin, guru, dan orang tua
                lebih tertib, cepat, dan aware.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--muted-foreground)] sm:text-lg">
                Dirancang untuk mendata siswa, mengatur kelas, menghubungkan SPP,
                memunculkan link Zoom, serta membantu guru mengisi tahfizh dan
                murajaah dalam satu sistem premium yang siap tumbuh menjadi SaaS.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/admin" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto">
                    Lihat Demo Admin
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>

                <Link href="/siswa" className="w-full sm:w-auto">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                    Lihat Portal Ortu
                  </Button>
                </Link>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {proofs.map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm font-medium text-[var(--foreground)] shadow-[0_10px_25px_rgba(15,23,42,0.04)]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute -left-8 top-10 hidden h-28 w-28 rounded-full bg-[rgba(37,134,154,0.16)] blur-3xl lg:block" />
              <div className="absolute -right-6 bottom-6 hidden h-32 w-32 rounded-full bg-[rgba(148,163,184,0.14)] blur-3xl lg:block" />

              <div className="relative rounded-[32px] border border-[rgba(37,134,154,0.16)] bg-white p-4 shadow-[0_28px_80px_rgba(15,23,42,0.08)] sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Live Product Preview
                    </p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                      AEEN System
                    </h2>
                  </div>

                  <div className="rounded-2xl bg-[var(--brand-primary-soft)] px-3 py-2 text-sm font-medium text-[var(--brand-primary-strong)]">
                    Demo
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[24px] bg-[linear-gradient(180deg,#ffffff_0%,#f7fafb_100%)] p-4 shadow-[0_10px_25px_rgba(15,23,42,0.04)]">
                    <p className="text-sm text-[var(--muted-foreground)]">Kelas Hari Ini</p>
                    <h3 className="mt-3 text-4xl font-semibold">12</h3>
                    <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                      Operasional aktif
                    </p>
                  </div>

                  <div className="rounded-[24px] bg-[linear-gradient(180deg,#f4fbfc_0%,#ffffff_100%)] p-4 shadow-[0_10px_25px_rgba(15,23,42,0.04)]">
                    <p className="text-sm text-[var(--muted-foreground)]">
                      Belum Hadir Pertama
                    </p>
                    <h3 className="mt-3 text-4xl font-semibold">3</h3>
                    <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                      Perlu follow-up
                    </p>
                  </div>

                  <div className="rounded-[24px] bg-[linear-gradient(180deg,#ffffff_0%,#f7fafb_100%)] p-4 shadow-[0_10px_25px_rgba(15,23,42,0.04)]">
                    <p className="text-sm text-[var(--muted-foreground)]">Invoice Jatuh Tempo</p>
                    <h3 className="mt-3 text-4xl font-semibold">5</h3>
                    <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                      Butuh aksi cepat
                    </p>
                  </div>

                  <div className="rounded-[24px] bg-[linear-gradient(180deg,#f4fbfc_0%,#ffffff_100%)] p-4 shadow-[0_10px_25px_rgba(15,23,42,0.04)]">
                    <p className="text-sm text-[var(--muted-foreground)]">Portal Mobile</p>
                    <h3 className="mt-3 text-4xl font-semibold">Ready</h3>
                    <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                      Untuk ortu & guru
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-[24px] border border-[var(--border)] bg-[var(--muted-2)] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)]">
                      <Smartphone className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">
                        Mobile-aware design
                      </p>
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                        Fokus ke orang tua, guru input, dan halaman sales.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-[24px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(37,134,154,0.08),rgba(255,255,255,0.92))] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[var(--brand-primary-strong)] shadow-[0_10px_20px_rgba(15,23,42,0.05)]">
                      <LayoutDashboard className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium text-[var(--foreground)]">
                        Struktur existing tetap dipakai
                      </p>
                      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                        Jadi tidak rombak total, hanya dipoles dan dipadukan dengan
                        gaya dashboard premium.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-[28px] border border-[var(--border)] bg-white p-5 shadow-[var(--shadow-soft)]"
                >
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[22px] bg-[var(--brand-primary-soft)] text-[var(--brand-primary-strong)] shadow-[0_12px_30px_rgba(37,134,154,0.12)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-14 grid gap-8 xl:grid-cols-[0.94fr_1.06fr]">
            <div className="rounded-[30px] border border-[var(--border)] bg-white p-6 shadow-[var(--shadow-soft)]">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-sm font-medium text-[var(--brand-primary-strong)]">
                <ShieldCheck className="h-4 w-4" />
                Kenapa sistem ini dibutuhkan
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
                Tantangan utamanya bukan sekadar desain, tapi awareness dan cashflow.
              </h2>

              <div className="mt-5 space-y-4">
                <div className="rounded-[24px] bg-[var(--muted-2)] p-4">
                  <p className="font-medium text-[var(--foreground)]">
                    Siswa sudah daftar tapi belum mulai
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Tanpa status “belum hadir pertama”, admin sering telat follow-up
                    dan siswa menunda belajar.
                  </p>
                </div>

                <div className="rounded-[24px] bg-[var(--muted-2)] p-4">
                  <p className="font-medium text-[var(--foreground)]">
                    SPP bulan depan terlambat terbaca
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Akibatnya regroup terlambat dan kelas tidak stabil untuk cashflow.
                  </p>
                </div>

                <div className="rounded-[24px] bg-[var(--muted-2)] p-4">
                  <p className="font-medium text-[var(--foreground)]">
                    Reminder terlalu bergantung broadcast
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Grup chat jarang dibaca, email juga tidak selalu efektif.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[30px] border border-[var(--border)] bg-white p-6 shadow-[var(--shadow-soft)]">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[rgba(251,173,63,0.14)] px-3 py-1 text-sm font-medium text-[#9a6506]">
                <BellRing className="h-4 w-4" />
                Alur kerja yang disarankan
              </div>

              <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
                Billing dan jadwal dibuat lebih logis.
              </h2>

              <div className="mt-5 grid gap-3">
                {steps.map((step, index) => (
                  <div
                    key={step}
                    className="flex gap-4 rounded-[24px] border border-[var(--border)] bg-[var(--muted-2)] p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-sm font-semibold text-[var(--brand-primary-strong)] shadow-[0_10px_20px_rgba(15,23,42,0.04)]">
                      {index + 1}
                    </div>
                    <p className="font-medium text-[var(--foreground)]">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-14 rounded-[30px] border border-[var(--border)] bg-white p-6 shadow-[var(--shadow-soft)]">
            <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--brand-primary-soft)] px-3 py-1 text-sm font-medium text-[var(--brand-primary-strong)]">
                  <ShieldCheck className="h-4 w-4" />
                  Cocok untuk sekolah / lembaga / tahfizh online
                </div>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-3xl">
                  Ingin website aplikasi siswa yang terlihat premium dan siap dipakai tim?
                </h2>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted-foreground)] sm:text-base">
                  Sistem ini cocok untuk operasional siswa, pengelolaan kelas,
                  pengingat belajar, billing, dan portal orang tua dalam satu alur
                  yang lebih tertib.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/admin" className="w-full sm:w-auto">
                  <Button className="w-full sm:w-auto">Buka Demo</Button>
                </Link>
                <Button variant="secondary" className="w-full sm:w-auto">
                  Hubungi Tim
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}