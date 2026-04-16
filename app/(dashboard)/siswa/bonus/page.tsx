"use client";

import { useEffect, useState } from "react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { EmptyState } from "@/components/states/empty-state";
import { RewardProgressCard } from "@/components/parent-portal/reward-progress-card";
import { RewardTierCard } from "@/components/parent-portal/reward-tier-card";
import { RewardUnlockBanner } from "@/components/parent-portal/reward-unlock-banner";
import { getStudentRewardsApi, syncRewardsApi } from "@/lib/api/rewards";
import type { StudentRewardOverview, UserReward } from "@/types/reward";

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

export default function StudentBonusPage() {
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [overview, setOverview] = useState<StudentRewardOverview | null>(null);
  const [unlockedNow, setUnlockedNow] = useState<UserReward[]>([]);
  const [isResolvingStudent, setIsResolvingStudent] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState("");

  async function resolveStudentSession() {
    const response = await fetch("/api/auth/siswa/me", {
      cache: "no-store",
    });

    const json = (await response.json()) as StudentMeResponse;

    if (!response.ok || !json.ok || !json.profile?.studentId) {
      throw new Error(json.message || "Session siswa tidak ditemukan.");
    }

    return json.profile;
  }

  async function loadRewards(activeStudentId: string) {
    const [syncResponse, rewardResponse] = await Promise.all([
      syncRewardsApi(activeStudentId),
      getStudentRewardsApi(activeStudentId),
    ]);

    setUnlockedNow(syncResponse.unlockedNow || []);
    setOverview(rewardResponse.overview);
  }

  async function loadData() {
    try {
      setIsResolvingStudent(true);
      setIsLoading(true);
      setError("");

      const profile = await resolveStudentSession();
      setStudentId(profile.studentId);
      setStudentName(profile.fullName || profile.studentId);

      await loadRewards(profile.studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat bonus siswa");
      setOverview(null);
      setUnlockedNow([]);
      setStudentId("");
      setStudentName("");
    } finally {
      setIsResolvingStudent(false);
      setIsLoading(false);
    }
  }

  async function handleResync() {
    if (!studentId) return;

    try {
      setIsSyncing(true);
      setError("");

      const response = await syncRewardsApi(studentId);
      setUnlockedNow(response.unlockedNow || []);
      setOverview(response.overview);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal sinkron bonus");
    } finally {
      setIsSyncing(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <DashboardShell>
      <Topbar
        title="Bonus Anak"
        subtitle={
          studentId
            ? `Bonus dan reward berdasarkan pembayaran untuk ${studentName || studentId}`
            : "Membaca bonus dari session siswa aktif."
        }
      />

      {isResolvingStudent ? (
        <LoadingState title="Mencari identitas siswa aktif" />
      ) : isLoading ? (
        <LoadingState title="Memuat bonus siswa" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat bonus siswa"
          description={error}
          onAction={() => void loadData()}
        />
      ) : !overview ? (
        <EmptyState
          title="Bonus belum tersedia"
          description="Belum ada data bonus untuk siswa ini."
        />
      ) : (
        <>
          <RewardUnlockBanner unlockedNow={unlockedNow} />

          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => void handleResync()} disabled={isSyncing}>
              {isSyncing ? "Sinkron..." : "Sync Bonus dari Pembayaran"}
            </Button>
          </div>

          <div className="mt-5">
            <RewardProgressCard
              paidMonths={overview.paidMonths}
              nextTargetName={overview.nextTargetName}
              nextTargetMonths={overview.nextTargetMonths}
              progressToNextPercent={overview.progressToNextPercent}
              unlockedCount={overview.unlockedCount}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-3">
            {overview.tiers.map((tier) => (
              <RewardTierCard key={tier.id} item={tier} />
            ))}
          </div>
        </>
      )}
    </DashboardShell>
  );
}