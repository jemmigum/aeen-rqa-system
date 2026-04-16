"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BellRing, HandCoins } from "lucide-react";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/data-table/status-pill";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { getAdminSessionReportDetailApi } from "@/lib/api/session-monitoring";
import type { SessionReportDetailPayload } from "@/types/session-monitoring";

export default function AdminSessionReportDetailPage() {
  const params = useParams<{ id: string }>();
  const reportId = params.id;

  const [data, setData] = useState<SessionReportDetailPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDetail = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");
      const response = await getAdminSessionReportDetailApi(reportId);
      setData(response.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat detail session report"
      );
    } finally {
      setIsLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Detail Session Report" subtitle="Memuat detail sesi..." />
        <LoadingState title="Memuat detail session report" />
      </DashboardShell>
    );
  }

  if (error || !data) {
    return (
      <DashboardShell>
        <Topbar title="Detail Session Report" subtitle="Detail operasional sesi." />
        <ErrorState
          title="Gagal memuat detail session report"
          description={error || "Data tidak tersedia"}
          onAction={() => void loadDetail()}
        />
      </DashboardShell>
    );
  }

  const { bundle, derived } = data;

  return (
    <DashboardShell>
      <Topbar
        title={`Detail Session • ${bundle.report.className}`}
        subtitle="Baca kedisiplinan guru, attendance siswa, no-show, dan status honor dari satu sesi."
      />

      <div className="mb-5 flex flex-wrap gap-2.5">
        <Link href="/admin/session-reports">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>
        </Link>

        <Button variant="secondary">
          <BellRing className="h-4 w-4" />
          Reminder Guru
        </Button>

        <Button variant="secondary">
          <HandCoins className="h-4 w-4" />
          Review Honor
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Session Overview"
            title={bundle.report.className}
            description={`${bundle.report.teacherName} • ${bundle.report.scheduledDate} • ${bundle.report.scheduledTime}`}
            action={
              <div className="flex flex-wrap gap-2">
                <StatusPill value={derived.healthLevel} />
                <StatusPill value={bundle.report.reportDisciplineStatus} />
              </div>
            }
          />
          <PremiumCardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="text-sm text-[var(--muted-foreground)]">Reported Rate</p>
              <p className="mt-2 text-2xl font-semibold">{derived.reportedRate}%</p>
            </div>
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="text-sm text-[var(--muted-foreground)]">Absent Rate</p>
              <p className="mt-2 text-2xl font-semibold">{derived.absentRate}%</p>
            </div>
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="text-sm text-[var(--muted-foreground)]">No Setoran Rate</p>
              <p className="mt-2 text-2xl font-semibold">{derived.noSetoranRate}%</p>
            </div>
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="text-sm text-[var(--muted-foreground)]">Honor Eligible</p>
              <p className="mt-2 text-2xl font-semibold">
                {bundle.report.honorEligible ? "Ya" : "Pending"}
              </p>
            </div>
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="text-sm text-[var(--muted-foreground)]">Honor Unit</p>
              <p className="mt-2 text-2xl font-semibold">
                {bundle.report.honorUnitCount}
              </p>
            </div>
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="text-sm text-[var(--muted-foreground)]">Delay</p>
              <p className="mt-2 text-2xl font-semibold">
                {bundle.report.reportDelayHours} jam
              </p>
            </div>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Decision Lens"
            title="Apa yang perlu dilakukan admin"
            description="Gunakan insight ini untuk follow-up cepat."
          />
          <PremiumCardBody className="space-y-3">
            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="font-medium">Primary Reason</p>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                {derived.primaryReason}
              </p>
            </div>

            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="font-medium">Teacher Discipline</p>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Status laporan: {bundle.report.reportDisciplineStatus}. Delay:{" "}
                {bundle.report.reportDelayHours} jam.
              </p>
            </div>

            <div className="rounded-[22px] bg-[var(--muted)] p-4">
              <p className="font-medium">Honor Status</p>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Honor unit: {bundle.report.honorUnitCount}. Eligible:{" "}
                {bundle.report.honorEligible ? "ya" : "belum"}.
              </p>
            </div>
          </PremiumCardBody>
        </PremiumCard>
      </div>

      <div className="mt-5">
        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Student Breakdown"
            title="Detail siswa dalam sesi"
            description="Lihat siapa hadir, absent, atau hadir tanpa setoran."
          />
          <PremiumCardBody className="space-y-3">
            {bundle.students.map((student) => (
              <div
                key={student.studentId}
                className="rounded-[22px] border border-[var(--border)] bg-white p-4"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <p className="font-medium">{student.studentName}</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {student.studentId}
                    </p>
                    <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                      {student.note || student.absenceReason || "Tidak ada catatan tambahan"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <StatusPill value={student.attendanceStatus} />
                    <StatusPill value={student.learningStatus} />
                    {student.presentButNoSetoran ? (
                      <StatusPill value="present_no_setoran" />
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </PremiumCardBody>
        </PremiumCard>
      </div>
    </DashboardShell>
  );
}