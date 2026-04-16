"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { ReferralCard } from "@/components/parent-portal/growth/referral-card";
import { createGrowthReferralApi, getStudentGrowthOverviewApi } from "@/lib/api/growth";
import type { StudentGrowthOverview } from "@/types/growth";

export default function StudentReferralPage() {
  const searchParams = useSearchParams();
  const studentId = searchParams.get("studentId") || "";

  const [overview, setOverview] = useState<StudentGrowthOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadData() {
    if (!studentId) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await getStudentGrowthOverviewApi(studentId);
      setOverview(response.overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat referral page");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreateReferral(payload: {
    studentId: string;
    parentName: string;
    referredName: string;
    referredPhone?: string;
    referredProgramInterest?: string;
    notes?: string;
  }) {
    await createGrowthReferralApi(payload);
    await loadData();
  }

  useEffect(() => {
    void loadData();
  }, [studentId]);

  return (
    <DashboardShell>
      <Topbar
        title="Referral AEEN"
        subtitle={
          studentId
            ? `Referral keluarga untuk siswa ${studentId}`
            : "Tambahkan ?studentId=ID_SISWA pada URL."
        }
      />

      {!studentId ? (
        <EmptyState
          title="Student ID belum dipilih"
          description="Buka halaman ini dengan format /siswa/referral?studentId=OSID-25-0001"
        />
      ) : isLoading ? (
        <LoadingState title="Memuat referral page" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat referral page"
          description={error}
          onAction={() => void loadData()}
        />
      ) : !overview ? (
        <EmptyState
          title="Data growth belum ada"
          description="Student growth overview belum tersedia."
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
          <ReferralCard
            studentId={studentId}
            onSubmit={handleCreateReferral}
          />

          <div className="rounded-[24px] border border-[var(--border)] bg-white p-5">
            <p className="text-sm font-semibold">Riwayat Referral</p>
            <div className="mt-4 space-y-3">
              {overview.referralLeads.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  Belum ada referral yang dikirim.
                </p>
              ) : (
                overview.referralLeads.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[16px] border border-[var(--border)] p-4"
                  >
                    <p className="font-medium">{item.referredName}</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {item.referredProgramInterest || "Belum ada minat program"}
                    </p>
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                      Status: {item.status}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}