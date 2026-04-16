"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { UpsellCard } from "@/components/parent-portal/growth/upsell-card";
import { getStudentGrowthOverviewApi } from "@/lib/api/growth";
import type { StudentGrowthOverview } from "@/types/growth";

export default function StudentUpsellPage() {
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
      setError(err instanceof Error ? err.message : "Gagal memuat upsell page");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [studentId]);

  return (
    <DashboardShell>
      <Topbar
        title="Penawaran AEEN"
        subtitle={
          studentId
            ? `Upsell dan offer untuk siswa ${studentId}`
            : "Tambahkan ?studentId=ID_SISWA pada URL."
        }
      />

      {!studentId ? (
        <EmptyState
          title="Student ID belum dipilih"
          description="Buka halaman ini dengan format /siswa/upsell?studentId=OSID-25-0001"
        />
      ) : isLoading ? (
        <LoadingState title="Memuat upsell page" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat upsell page"
          description={error}
          onAction={() => void loadData()}
        />
      ) : !overview ? (
        <EmptyState
          title="Data growth belum ada"
          description="Student growth overview belum tersedia."
        />
      ) : (
        <UpsellCard items={overview.activeUpsells} />
      )}
    </DashboardShell>
  );
}