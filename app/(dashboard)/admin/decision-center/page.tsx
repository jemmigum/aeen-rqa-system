"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { DecisionKpiGrid } from "@/components/admin/decision/decision-kpi-grid";
import { DecisionListCard } from "@/components/admin/decision/decision-list-card";
import { DecisionAlertCard } from "@/components/admin/decision/decision-alert-card";
import {
  getClassesToMergeApi,
  getDecisionOverviewApi,
  getStudentsAtRiskApi,
  getTeachersToReviewApi,
} from "@/lib/api/decision";
import type {
  ClassMergeDecision,
  DecisionOverview,
  StudentAtRiskDecision,
  TeacherReviewDecision,
} from "@/types/decision";

export default function DecisionCenterPage() {
  const [overview, setOverview] = useState<DecisionOverview | null>(null);
  const [studentsAtRisk, setStudentsAtRisk] = useState<StudentAtRiskDecision[]>([]);
  const [classesToMerge, setClassesToMerge] = useState<ClassMergeDecision[]>([]);
  const [teachersToReview, setTeachersToReview] = useState<TeacherReviewDecision[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDecisionCenter() {
    try {
      setIsLoading(true);
      setError("");

      const [
        overviewResponse,
        studentsResponse,
        classesResponse,
        teachersResponse,
      ] = await Promise.all([
        getDecisionOverviewApi(),
        getStudentsAtRiskApi(),
        getClassesToMergeApi(),
        getTeachersToReviewApi(),
      ]);

      setOverview(overviewResponse.overview);
      setStudentsAtRisk(studentsResponse.items);
      setClassesToMerge(classesResponse.items);
      setTeachersToReview(teachersResponse.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat decision center"
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadDecisionCenter();
  }, []);

  return (
    <DashboardShell>
      <Topbar
        title="Decision Center"
        subtitle="AI tanpa AI — sistem membantu admin mengambil keputusan operasional."
      />

      {isLoading ? (
        <LoadingState title="Memuat decision center" />
      ) : error || !overview ? (
        <ErrorState
          title="Gagal memuat decision center"
          description={error || "Data overview tidak tersedia."}
          onAction={() => void loadDecisionCenter()}
        />
      ) : (
        <>
          <DecisionKpiGrid overview={overview} />

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_1fr]">
            <DecisionAlertCard
              title="Cara membaca Decision Engine"
              description="Ini bukan dashboard data biasa. Ini daftar keputusan yang harus diprioritaskan admin."
              bullets={[
                "Siswa at risk = siswa yang rawan drop karena risk tinggi, invoice overdue, atau reminder kritis menumpuk.",
                "Kelas perlu merge = kelas terlalu kecil atau utilisasinya rendah, sehingga secara operasional kurang efisien.",
                "Guru perlu review = performa pelaporan dan alert operasional menunjukkan potensi masalah.",
                "Prioritas critical harus diproses hari ini, high diproses minggu ini.",
              ]}
            />

            <DecisionAlertCard
              title="Dampak bisnis"
              description="Decision Engine membuat sistem bukan sekadar pencatatan, tapi mesin keputusan."
              bullets={[
                "Admin tidak mulai berpikir dari nol.",
                "Cashflow lebih cepat ditangani karena siswa berisiko langsung terlihat.",
                "Efisiensi kelas meningkat lewat rekomendasi merge.",
                "Kualitas operasional guru lebih terkontrol.",
              ]}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            <DecisionListCard
              eyebrow="Students"
              title="Siswa Hampir Drop"
              description="Prioritaskan follow-up siswa yang risk tinggi dan tagihannya bermasalah."
              items={studentsAtRisk.slice(0, 8).map((item) => ({
                id: item.studentId,
                title: item.studentName,
                subtitle: item.className || "-",
                reason: item.reason,
                recommendation: item.recommendation,
                priority: item.priority,
              }))}
              emptyText="Belum ada siswa yang masuk kategori at risk."
            />

            <DecisionListCard
              eyebrow="Classes"
              title="Kelas Perlu Merge"
              description="Lihat kelas yang terlalu kecil atau utilisasinya kurang sehat."
              items={classesToMerge.slice(0, 8).map((item) => ({
                id: item.classId,
                title: item.className,
                subtitle: item.teacherName || "-",
                reason: item.reason,
                recommendation: item.recommendation,
                priority: item.priority,
              }))}
              emptyText="Belum ada kelas yang perlu dipertimbangkan untuk merge."
            />
          </div>

          <div className="mt-5">
            <DecisionListCard
              eyebrow="Teachers"
              title="Guru Perlu Review"
              description="Pantau guru yang pelaporannya sering terlambat, hilang, atau memicu alert operasional."
              items={teachersToReview.slice(0, 8).map((item) => ({
                id: item.teacherId,
                title: item.teacherName,
                subtitle: `${item.assignedClassCount} kelas • ${item.totalAlertCount} alert`,
                reason: item.reason,
                recommendation: item.recommendation,
                priority: item.priority,
              }))}
              emptyText="Belum ada guru yang perlu review khusus."
            />
          </div>
        </>
      )}
    </DashboardShell>
  );
}