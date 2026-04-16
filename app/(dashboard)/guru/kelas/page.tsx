"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, GraduationCap, Users, AlertTriangle } from "lucide-react";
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
import { DataTableShell } from "@/components/data-table/data-table-shell";
import {
  PremiumTable,
  PremiumTableCell,
  PremiumTableRow,
} from "@/components/data-table/premium-table";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { getGuruClassesApi } from "@/lib/api/teacher-session";
import type { TeacherClassListItem } from "@/types/teacher-session";

export default function GuruClassesPage() {
  const [items, setItems] = useState<TeacherClassListItem[]>([]);
  const [source, setSource] = useState("unknown");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadClasses = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getGuruClassesApi();
      setItems(response.items);
      setSource(response.source);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kelas guru");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const healthy = useMemo(
    () => items.filter((item) => item.status === "Sehat").length,
    [items]
  );

  const warning = useMemo(
    () => items.filter((item) => item.status === "Warning").length,
    [items]
  );

  const regroup = useMemo(
    () => items.filter((item) => item.status === "Regroup").length,
    [items]
  );

  const totalStudents = useMemo(
    () => items.reduce((acc, item) => acc + item.active, 0),
    [items]
  );

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Kelas Saya"
          subtitle="Memuat kelas real guru dari data layer aktif."
        />
        <LoadingState title="Memuat kelas guru" />
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell>
        <Topbar
          title="Kelas Saya"
          subtitle="Pantau kelas, roster siswa, dan mulai input laporan sesi."
        />
        <ErrorState
          title="Gagal memuat kelas guru"
          description={error}
          onAction={() => void loadClasses()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Kelas Saya"
        subtitle={`Pantau kelas yang Anda pegang dan mulai input session report. Source: ${source}.`}
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Kelas"
          value={String(items.length)}
          helper="Semua kelas guru"
          icon={<CalendarDays className="h-5 w-5" />}
        />
        <KpiCard
          title="Sehat"
          value={String(healthy)}
          helper="Stabil"
          icon={<Users className="h-5 w-5" />}
          tone="success"
        />
        <KpiCard
          title="Warning"
          value={String(warning)}
          helper="Perlu dipantau"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="warning"
        />
        <KpiCard
          title="Total Siswa"
          value={String(totalStudents)}
          helper="Akumulasi aktif"
          icon={<GraduationCap className="h-5 w-5" />}
        />
      </div>

      <div className="mt-5">
        <DataTableShell
          title="Daftar Kelas Guru"
          description="Masuk ke halaman kelas untuk mengisi session report real berdasarkan roster siswa."
          primaryAction={
            <Button variant="secondary" onClick={() => void loadClasses()}>
              Refresh
            </Button>
          }
        >
          <PremiumTable
            headers={[
              "Kelas",
              "Program",
              "Guru",
              "Jadwal",
              "Siswa Aktif",
              "Status",
              "Aksi",
            ]}
          >
            {items.map((item) => (
              <PremiumTableRow key={item.id}>
                <PremiumTableCell>
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
                      {item.id}
                    </p>
                  </div>
                </PremiumTableCell>
                <PremiumTableCell>{item.program}</PremiumTableCell>
                <PremiumTableCell>{item.teacher}</PremiumTableCell>
                <PremiumTableCell>{item.schedule}</PremiumTableCell>
                <PremiumTableCell>{item.active}</PremiumTableCell>
                <PremiumTableCell>
                  <StatusPill value={item.status} />
                </PremiumTableCell>
                <PremiumTableCell>
                  <Link href={`/guru/kelas/${item.id}`}>
                    <Button size="sm" variant="secondary">
                      Buka Kelas
                    </Button>
                  </Link>
                </PremiumTableCell>
              </PremiumTableRow>
            ))}
          </PremiumTable>
        </DataTableShell>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Workflow"
            title="1. Buka kelas"
            description="Pilih kelas untuk melihat roster siswa real."
          />
          <PremiumCardBody>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              Halaman kelas sekarang sudah diarahkan untuk membaca siswa dari Firestore,
              bukan lagi demo roster statis.
            </p>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Workflow"
            title="2. Isi laporan"
            description="Attendance, tahfizh, dan murajaah."
          />
          <PremiumCardBody>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              Guru cukup isi satu form per sesi, lalu attendance siswa, heatmap murajaah,
              dan honor session akan terbentuk otomatis.
            </p>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Workflow"
            title="3. Submit session"
            description="Masuk ke monitoring admin."
          />
          <PremiumCardBody>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              Session report yang sudah dikirim akan langsung terbaca oleh admin monitoring
              session engine.
            </p>
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}