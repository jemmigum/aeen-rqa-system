import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { classes, students } from "@/lib/mock/data";

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolved = await params;
  const cls = classes.find((c) => c.id === resolved.id);

  if (!cls) {
    return (
      <DashboardShell>
        <Topbar
          title="Detail Kelas"
          subtitle="Data kelas tidak ditemukan."
        />
        <div className="space-y-5">
          <PremiumCard>
            <PremiumCardBody className="py-10">
              <div className="flex flex-col items-start gap-4">
                <p className="text-sm text-[var(--muted-foreground)]">
                  Kelas dengan ID tersebut tidak ditemukan di data saat ini.
                </p>
                <Link href="/admin/kelas">
                  <Button variant="secondary">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke daftar kelas
                  </Button>
                </Link>
              </div>
            </PremiumCardBody>
          </PremiumCard>
        </div>
      </DashboardShell>
    );
  }

  const roster = students.filter((s) => s.className === cls.name);

  return (
    <DashboardShell>
      <Topbar
        title={cls.name}
        subtitle="Lihat informasi kelas, kesehatan komposisi siswa, dan roster belajar."
      />

      <div className="mb-5">
        <Link href="/admin/kelas">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke daftar kelas
          </Button>
        </Link>
      </div>

      <div className="space-y-5">
        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Class Overview"
            title={cls.name}
            description="Ringkasan data inti kelas untuk admin operasional."
          />
          <PremiumCardBody>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-[22px] bg-[var(--muted)] p-4">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Program
                </p>
                <p className="mt-2 font-medium">{cls.program}</p>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Guru
                </p>
                <p className="mt-2 font-medium">{cls.teacher}</p>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Jadwal
                </p>
                <p className="mt-2 font-medium">{cls.schedule}</p>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Status
                </p>
                <div className="mt-2">
                  <StatusPill value={cls.status} />
                </div>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4 md:col-span-2">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Zoom
                </p>
                <p className="mt-2 font-medium">{cls.zoom}</p>
              </div>
            </div>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Class Health"
            title="Kesehatan kelas"
            description="Membaca stabilitas kelas dari sisi siswa, risiko, dan unpaid."
          />
          <PremiumCardBody>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[22px] bg-[var(--muted)] p-4 text-center">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Active
                </p>
                <p className="mt-2 text-[24px] font-semibold">{cls.active}</p>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4 text-center">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  At Risk
                </p>
                <p className="mt-2 text-[24px] font-semibold text-amber-600">
                  {cls.atRisk}
                </p>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4 text-center">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Unpaid
                </p>
                <p className="mt-2 text-[24px] font-semibold text-red-500">
                  {cls.unpaid}
                </p>
              </div>

              <div className="rounded-[22px] bg-[var(--muted)] p-4 text-center">
                <p className="text-[13px] text-[var(--muted-foreground)]">
                  Capacity
                </p>
                <p className="mt-2 text-[24px] font-semibold">
                  {cls.active}/{cls.maxCapacity}
                </p>
              </div>
            </div>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Roster"
            title="Daftar siswa"
            description="Roster siswa yang saat ini terhubung dengan kelas ini."
          />
          <PremiumCardBody>
            {roster.length ? (
              <div className="space-y-3">
                {roster.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-col gap-3 rounded-[20px] border border-[var(--border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-[var(--foreground)]">
                        {s.fullName}
                      </p>
                      <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                        {s.program}
                      </p>
                    </div>
                    <StatusPill value={s.status} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-[20px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                Belum ada siswa yang terhubung ke kelas ini.
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}