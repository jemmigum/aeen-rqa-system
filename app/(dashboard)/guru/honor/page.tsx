"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HandCoins, Loader2, RefreshCcw, Send } from "lucide-react";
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
import { StatusPill } from "@/components/data-table/status-pill";
import {
  createHonorRequestApi,
  fetchTeacherHonorDetail,
} from "@/lib/api/honor";
import type { TeacherHonorDetailResponse } from "@/types/honor";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

/**
 * Sementara teacherId masih placeholder via query param:
 * /guru/honor?teacherId=xxx
 * Nanti saat auth guru real jadi, ambil dari session login.
 */
export default function GuruHonorPage() {
  const [teacherId, setTeacherId] = useState<string>("");
  const [data, setData] = useState<TeacherHonorDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setTeacherId(params.get("teacherId") || "teacher-demo");
  }, []);

  const loadData = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoading(true);
      setError("");

      const response = await fetchTeacherHonorDetail({
        tenantId: DEFAULT_TENANT_ID,
        teacherId,
      });

      setData(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat halaman honor guru",
      );
    } finally {
      setIsLoading(false);
    }
  }, [teacherId]);

  useEffect(() => {
    if (!teacherId) return;
    void loadData();
  }, [teacherId, loadData]);

  const summary = data?.summary ?? null;
  const unitRate = data?.unitRate ?? 0;
  const sessions = data?.sessions ?? [];
  const requests = data?.requests ?? [];

  const canRequest = useMemo(() => {
    return Boolean(summary && summary.totalUnitsAvailable > 0);
  }, [summary]);

  async function handleSubmitRequest() {
    if (!summary) return;

    try {
      setIsSubmitting(true);
      setError("");

      await createHonorRequestApi({
        tenantId: DEFAULT_TENANT_ID,
        teacherId: summary.teacherId,
        teacherName: summary.teacherName,
        note: "Pengajuan honor dari portal guru",
      });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membuat pengajuan honor",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DashboardShell>
      <Topbar
        title="Honor Guru"
        subtitle="Lihat unit, nominal, request pencairan, dan status approval admin."
      />

      {isLoading ? (
        <LoadingState title="Memuat honor guru" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat honor guru"
          description={error}
          onAction={() => void loadData()}
        />
      ) : !summary ? (
        <ErrorState
          title="Data honor guru belum tersedia"
          description="Belum ada sesi yang terhubung ke guru ini."
          onAction={() => void loadData()}
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
            <KpiCard
              title="Eligible Units"
              value={`${summary.totalUnitsEligible}`}
              helper="Total unit honor"
              icon={<HandCoins className="h-5 w-5" />}
            />
            <KpiCard
              title="Available Units"
              value={`${summary.totalUnitsAvailable}`}
              helper="Siap diajukan"
              icon={<HandCoins className="h-5 w-5" />}
              tone="success"
            />
            <KpiCard
              title="Requested Units"
              value={`${summary.totalUnitsRequested}`}
              helper="Menunggu review admin"
              icon={<Send className="h-5 w-5" />}
              tone="warning"
            />
            <KpiCard
              title="Approved Amount"
              value={formatCurrency(summary.totalAmountApproved)}
              helper="Sudah disetujui"
              icon={<HandCoins className="h-5 w-5" />}
              tone="success"
            />
            <KpiCard
              title="Paid Amount"
              value={formatCurrency(summary.totalAmountPaid)}
              helper="Sudah dibayar"
              icon={<HandCoins className="h-5 w-5" />}
              tone="success"
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Honor Summary"
                title={summary.teacherName}
                description={`Honor dihitung per sesi/jam. Rate per unit: ${formatCurrency(
                  unitRate,
                )}`}
              />
              <PremiumCardBody className="grid gap-3 md:grid-cols-2">
                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Available Amount
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(summary.totalAmountAvailable)}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Requested Amount
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(summary.totalAmountRequested)}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Approved Amount
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(summary.totalAmountApproved)}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    Paid Amount
                  </p>
                  <p className="mt-1 text-2xl font-semibold">
                    {formatCurrency(summary.totalAmountPaid)}
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Quick Actions"
                title="Ajukan pencairan honor"
                description="Sistem akan mengambil semua sesi available milik guru ini."
              />
              <PremiumCardBody className="space-y-3">
                <Button
                  onClick={() => void handleSubmitRequest()}
                  disabled={!canRequest || isSubmitting}
                  className="w-full"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mengajukan...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Ajukan Honor
                    </>
                  )}
                </Button>

                <Button
                  variant="secondary"
                  onClick={() => void loadData()}
                  className="w-full"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Refresh
                </Button>

                <div className="rounded-[20px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                  Available: {summary.availableSessions} sesi /{" "}
                  {summary.totalUnitsAvailable} unit /{" "}
                  {formatCurrency(summary.totalAmountAvailable)}
                </div>
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Sesi Honor"
                title="Sesi terbaru"
                description="Pantau claim status tiap sesi."
              />
              <PremiumCardBody className="space-y-3">
                {sessions.slice(0, 10).map((session) => (
                  <div
                    key={session.id}
                    className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="font-medium">
                          {session.className || "Tanpa kelas"}
                        </p>
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          {session.scheduledDate || "-"} • Unit{" "}
                          {session.honorUnitCount} • Nominal{" "}
                          {formatCurrency(session.honorUnitCount * unitRate)}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <StatusPill value={session.claimStatus} />
                        <StatusPill
                          value={
                            session.honorEligible ? "eligible" : "not_eligible"
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Riwayat Request"
                title="Pengajuan honor"
                description="Lihat status request honor guru."
              />
              <PremiumCardBody className="space-y-3">
                {requests.length ? (
                  requests.map((request) => (
                    <div
                      key={request.id}
                      className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="font-medium">
                            {request.totalUnits} unit •{" "}
                            {formatCurrency(request.totalAmount)}
                          </p>
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                            {request.totalSessions} sesi •{" "}
                            {request.requestedAt || request.createdAt || "-"}
                          </p>
                        </div>

                        <StatusPill value={request.status} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[20px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                    Belum ada pengajuan honor.
                  </div>
                )}
              </PremiumCardBody>
            </PremiumCard>
          </div>
        </>
      )}
    </DashboardShell>
  );
}