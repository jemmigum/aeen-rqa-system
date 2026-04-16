"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCcw,
  Save,
  Wallet,
  XCircle,
} from "lucide-react";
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
  approveHonorRequestApi,
  fetchHonorDashboard,
  fetchHonorPayouts,
  fetchHonorConfig,
  markHonorRequestPaidApi,
  rejectHonorRequestApi,
  updateHonorConfig,
} from "@/lib/api/honor";
import type { HonorDashboardResponse } from "@/types/honor";
import type { HonorPayoutRecord } from "@/types/honor-config";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function AdminHonorPage() {
  const [data, setData] = useState<HonorDashboardResponse | null>(null);
  const [payouts, setPayouts] = useState<HonorPayoutRecord[]>([]);
  const [unitRate, setUnitRate] = useState("35000");
  const [payoutNotes, setPayoutNotes] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const [dashboard, config, payoutList] = await Promise.all([
        fetchHonorDashboard({ tenantId: DEFAULT_TENANT_ID }),
        fetchHonorConfig({ tenantId: DEFAULT_TENANT_ID }),
        fetchHonorPayouts({ tenantId: DEFAULT_TENANT_ID }),
      ]);

      setData(dashboard);
      setUnitRate(String(config.unitRate || 0));
      setPayoutNotes(config.payoutNotes || "");
      setPayouts(payoutList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat dashboard honor admin",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleApprove(requestId: string) {
    try {
      setWorkingId(requestId);
      setError("");

      await approveHonorRequestApi({
        tenantId: DEFAULT_TENANT_ID,
        requestId,
        adminNote: "Disetujui admin",
      });

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal approve request");
    } finally {
      setWorkingId(null);
    }
  }

  async function handleReject(requestId: string) {
    try {
      setWorkingId(requestId);
      setError("");

      await rejectHonorRequestApi({
        tenantId: DEFAULT_TENANT_ID,
        requestId,
        adminNote: "Ditolak admin",
      });

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal reject request");
    } finally {
      setWorkingId(null);
    }
  }

  async function handleMarkPaid(requestId: string) {
    try {
      setWorkingId(requestId);
      setError("");

      await markHonorRequestPaidApi({
        tenantId: DEFAULT_TENANT_ID,
        requestId,
        adminNote: "Honor sudah dibayar",
      });

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mark paid request");
    } finally {
      setWorkingId(null);
    }
  }

  async function handleSaveConfig() {
    try {
      setSavingConfig(true);
      setError("");

      await updateHonorConfig({
        tenantId: DEFAULT_TENANT_ID,
        unitRate: Number(unitRate || 0),
        payoutNotes,
      });

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal simpan honor config");
    } finally {
      setSavingConfig(false);
    }
  }

  const teachers = data?.teachers ?? [];
  const requests = data?.requests ?? [];

  const totalAvailableAmount = useMemo(
    () => teachers.reduce((sum, item) => sum + item.totalAmountAvailable, 0),
    [teachers],
  );
  const totalRequestedAmount = useMemo(
    () => teachers.reduce((sum, item) => sum + item.totalAmountRequested, 0),
    [teachers],
  );
  const totalApprovedAmount = useMemo(
    () => teachers.reduce((sum, item) => sum + item.totalAmountApproved, 0),
    [teachers],
  );
  const totalPaidAmount = useMemo(
    () => teachers.reduce((sum, item) => sum + item.totalAmountPaid, 0),
    [teachers],
  );

  return (
    <DashboardShell>
      <Topbar
        title="Honor Admin"
        subtitle="Pantau unit, nominal honor, approval, dan payout ledger guru."
      />

      {isLoading ? (
        <LoadingState title="Memuat dashboard honor admin" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat dashboard honor"
          description={error}
          onAction={() => void loadData()}
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
            <KpiCard title="Guru" value={`${teachers.length}`} helper="Guru dengan data honor" />
            <KpiCard
              title="Available Amount"
              value={formatCurrency(totalAvailableAmount)}
              helper="Belum diajukan"
              tone="success"
            />
            <KpiCard
              title="Requested Amount"
              value={formatCurrency(totalRequestedAmount)}
              helper="Menunggu admin"
              tone="warning"
            />
            <KpiCard
              title="Approved Amount"
              value={formatCurrency(totalApprovedAmount)}
              helper="Siap dibayar"
              tone="success"
            />
            <KpiCard
              title="Paid Amount"
              value={formatCurrency(totalPaidAmount)}
              helper="Sudah dibayar"
              tone="success"
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Honor Settings"
                title="Rate honor per unit"
                description="Dipakai untuk menghitung nominal honor request dan payout."
              />
              <PremiumCardBody className="space-y-4">
                <label className="block space-y-2">
                  <span className="text-sm font-medium">Unit Rate (IDR)</span>
                  <input
                    value={unitRate}
                    onChange={(event) => setUnitRate(event.target.value)}
                    type="number"
                    className="h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-3 text-sm outline-none"
                  />
                </label>

                <label className="block space-y-2">
                  <span className="text-sm font-medium">Catatan payout</span>
                  <textarea
                    value={payoutNotes}
                    onChange={(event) => setPayoutNotes(event.target.value)}
                    rows={4}
                    className="w-full rounded-[16px] border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none"
                  />
                </label>

                <Button onClick={() => void handleSaveConfig()} disabled={savingConfig}>
                  {savingConfig ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Config
                    </>
                  )}
                </Button>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Teacher Honor Summary"
                title="Rekap honor per guru"
                description="Lihat available, requested, approved, dan paid per guru."
                action={
                  <Button variant="secondary" onClick={() => void loadData()}>
                    <RefreshCcw className="h-4 w-4" />
                    Refresh
                  </Button>
                }
              />
              <PremiumCardBody className="space-y-3">
                {teachers.map((teacher) => (
                  <div
                    key={teacher.teacherId}
                    className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                  >
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="font-medium">{teacher.teacherName}</p>
                        <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                          Available {formatCurrency(teacher.totalAmountAvailable)} • Requested{" "}
                          {formatCurrency(teacher.totalAmountRequested)} • Approved{" "}
                          {formatCurrency(teacher.totalAmountApproved)} • Paid{" "}
                          {formatCurrency(teacher.totalAmountPaid)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <StatusPill value={`available ${teacher.availableSessions}`} />
                        <StatusPill value={`requested ${teacher.requestedSessions}`} />
                        <StatusPill value={`approved ${teacher.approvedSessions}`} />
                        <StatusPill value={`paid ${teacher.paidSessions}`} />
                      </div>
                    </div>
                  </div>
                ))}
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Honor Requests"
                title="Daftar pengajuan honor"
                description="Approve, reject, atau mark paid langsung dari admin."
              />
              <PremiumCardBody className="space-y-3">
                {requests.length ? (
                  requests.map((request) => {
                    const isWorking = workingId === request.id;
                    const canApprove = request.status === "requested";
                    const canReject = request.status === "requested";
                    const canPay = request.status === "approved";

                    return (
                      <div
                        key={request.id}
                        className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div>
                            <p className="font-medium">{request.teacherName}</p>
                            <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                              {request.totalSessions} sesi • {request.totalUnits} unit •{" "}
                              {formatCurrency(request.totalAmount)}
                            </p>
                            {request.note ? (
                              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                                Catatan guru: {request.note}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex flex-col gap-3 lg:items-end">
                            <StatusPill value={request.status} />

                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant="secondary"
                                onClick={() => void handleApprove(request.id)}
                                disabled={!canApprove || isWorking}
                              >
                                {isWorking ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-4 w-4" />
                                )}
                                Approve
                              </Button>

                              <Button
                                variant="secondary"
                                onClick={() => void handleReject(request.id)}
                                disabled={!canReject || isWorking}
                              >
                                {isWorking ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <XCircle className="h-4 w-4" />
                                )}
                                Reject
                              </Button>

                              <Button
                                variant="secondary"
                                onClick={() => void handleMarkPaid(request.id)}
                                disabled={!canPay || isWorking}
                              >
                                {isWorking ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Wallet className="h-4 w-4" />
                                )}
                                Mark Paid
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-[20px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                    Belum ada request honor.
                  </div>
                )}
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Payout Ledger"
                title="Riwayat pembayaran honor"
                description="Catatan payout honor yang sudah ditandai paid."
              />
              <PremiumCardBody className="space-y-3">
                {payouts.length ? (
                  payouts.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[20px] border border-[var(--border)] bg-white p-4"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="font-medium">{item.teacherName}</p>
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                            {item.totalUnits} unit • {formatCurrency(item.totalAmount)} •{" "}
                            {item.paidAt || item.createdAt || "-"}
                          </p>
                        </div>

                        <StatusPill value="paid" />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[20px] bg-[var(--muted)] p-4 text-sm text-[var(--muted-foreground)]">
                    Belum ada payout honor.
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