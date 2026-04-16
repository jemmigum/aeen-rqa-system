"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Download, Plus, RotateCcw, Trash2 } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { TableToolbar } from "@/components/data-table/table-toolbar";
import { SegmentedTabs } from "@/components/filters/segmented-tabs";
import {
  AdvancedTable,
  type AdvancedTableColumn,
} from "@/components/data-table/advanced-table";
import { TablePagination } from "@/components/data-table/table-pagination";
import { RowActions } from "@/components/data-table/row-actions";
import {
  PremiumCard,
  PremiumCardBody,
} from "@/components/dashboard/premium/premium-card";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";

import type { StudentOperationalSnapshot } from "@/types/student";
import type { StudentScheduleAssignment } from "@/types/student-schedule";

import { getStudentsApi } from "@/lib/api/students";

type TabValue = "all" | "safe" | "attention" | "critical";
type SortDirection = "asc" | "desc";
type BillingGroup = "all" | "unpaid" | "active" | "expiring" | "expired";

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE_MS = 450;
const DAYS_ORDER = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

type StudentOperationalSnapshotWithSchedules = StudentOperationalSnapshot & {
  activeSchedules?: StudentScheduleAssignment[];
  billingStatusLabel?: string;
  billingStatusHint?: string;
};

type StudentListSummary = {
  baseCount: number;
  safeCount: number;
  attentionCount: number;
  criticalCount: number;
  billingInactiveCount: number;
};

function getDisplayedStudentId(item: StudentOperationalSnapshot) {
  const possibleIds = [item.record.id, item.record.legacyId]
    .map((value) => String(value || "").trim())
    .filter(Boolean);

  return possibleIds[0] || "-";
}

function formatDateLabel(value?: string | null) {
  if (!value) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseDateOnly(value?: string | null) {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getBusinessBillingState(item: StudentOperationalSnapshot) {
  const dueDate = parseDateOnly(item.record.billing.nextDueDate || "");
  const today = startOfToday();
  const currentStatus = String(
    item.record.billing.currentStatus || "",
  ).toLowerCase();
  const hasOverdue = item.overdueInvoiceCount > 0;
  const hasUnpaid = item.unpaidInvoiceCount > 0;
  const hasPaymentHistory =
    item.paymentCount > 0 || Boolean(item.latestPaymentDate);

  if (dueDate && dueDate >= today) {
    return "active" as const;
  }

  if (dueDate && dueDate < today) {
    return hasPaymentHistory ? ("expired" as const) : ("unpaid" as const);
  }

  if (hasOverdue || currentStatus === "overdue") {
    return "expired" as const;
  }

  if (hasUnpaid || currentStatus === "upcoming") {
    return "unpaid" as const;
  }

  if (currentStatus === "paid" && hasPaymentHistory) {
    return "active" as const;
  }

  return "empty" as const;
}

function getPaymentLabel(item: StudentOperationalSnapshot) {
  if ((item as StudentOperationalSnapshotWithSchedules).billingStatusLabel) {
    return (item as StudentOperationalSnapshotWithSchedules)
      .billingStatusLabel!;
  }

  const state = getBusinessBillingState(item);

  if (state === "active") return "Aktif";
  if (state === "expired") return "Expired";
  if (state === "unpaid") return "Belum";
  return "Belum";
}

function getPaymentTone(item: StudentOperationalSnapshot) {
  const label = getPaymentLabel(item);

  if (label === "Aktif") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (label === "Expired") {
    return "border-red-200 bg-red-50 text-red-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getPaymentSubtext(item: StudentOperationalSnapshot) {
  const label = getPaymentLabel(item);
  const due = formatDateLabel(item.record.billing.nextDueDate || "");
  const latestPaid = formatDateLabel(item.latestPaymentDate || "");

  if (label === "Aktif") {
    if (latestPaid && due) return `bayar ${latestPaid} • s.d. ${due}`;
    if (latestPaid) return `bayar ${latestPaid}`;
    if (due) return `aktif s.d. ${due}`;
    return "periode aktif";
  }

  if (label === "Expired") {
    if (latestPaid && due) return `bayar ${latestPaid} • berakhir ${due}`;
    if (latestPaid) return `bayar ${latestPaid}`;
    if (due) return `berakhir ${due}`;
    return "periode sudah lewat";
  }

  if (latestPaid) {
    return `bayar terakhir ${latestPaid}`;
  }

  if (due) {
    return `jatuh tempo ${due}`;
  }

  if (item.unpaidInvoiceCount > 0) {
    return `${item.unpaidInvoiceCount} belum dibayar`;
  }

  return "belum ada pembayaran";
}

function getPaymentHint(item: StudentOperationalSnapshot) {
  if ((item as StudentOperationalSnapshotWithSchedules).billingStatusHint) {
    return (item as StudentOperationalSnapshotWithSchedules)
      .billingStatusHint!;
  }

  const due = formatDateLabel(item.record.billing.nextDueDate || "");
  const latestPaid = formatDateLabel(item.latestPaymentDate || "");

  if (getPaymentLabel(item) === "Aktif") {
    if (latestPaid && due) {
      return `Bayar terakhir ${latestPaid}, periode aktif sampai ${due}`;
    }

    return due
      ? `Akses aktif berdasarkan periode sampai ${due}`
      : latestPaid
        ? `Bayar terakhir ${latestPaid}`
        : "Pembayaran aktif";
  }

  if (getPaymentLabel(item) === "Expired") {
    if (latestPaid && due) {
      return `Bayar terakhir ${latestPaid}, periode berakhir ${due}`;
    }

    return due
      ? `Periode terakhir berakhir ${due}`
      : "Periode pembayaran sudah berakhir";
  }

  return latestPaid
    ? `Bayar terakhir ${latestPaid}, namun belum ada periode aktif saat ini`
    : "Belum ada pembayaran aktif";
}

function sortAssignments(assignments: StudentScheduleAssignment[]) {
  return [...assignments].sort((a, b) => {
    const dayCompare =
      DAYS_ORDER.indexOf(a.day) === DAYS_ORDER.indexOf(b.day)
        ? 0
        : DAYS_ORDER.indexOf(a.day) - DAYS_ORDER.indexOf(b.day);

    if (dayCompare !== 0) return dayCompare;

    return String(a.time || "").localeCompare(String(b.time || ""), "id");
  });
}

function getAbsenceVisualState(
  item: StudentOperationalSnapshot,
  assignments: StudentScheduleAssignment[],
) {
  if (!assignments.length) return "empty" as const;

  if (
    item.noShowCount > 0 &&
    item.noShowCount >= Math.max(1, item.attendedCount)
  ) {
    return "danger" as const;
  }

  if (item.attendedCount > 0 && item.attendanceRate >= 80) {
    return "success" as const;
  }

  return "pending" as const;
}

function DayAttendanceChips({
  item,
  assignments,
}: {
  item: StudentOperationalSnapshot;
  assignments: StudentScheduleAssignment[];
}) {
  const sorted = sortAssignments(assignments);
  const state = getAbsenceVisualState(item, sorted);

  if (!sorted.length) {
    return (
      <div className="text-xs text-[var(--muted-foreground)]">
        Belum ada jadwal aktif
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {sorted.map((assignment, index) => {
        const baseClass =
          state === "success"
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : state === "danger"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-amber-200 bg-amber-50 text-amber-700";

        const icon =
          state === "success" ? "✅" : state === "danger" ? "❌" : "⏳";

        return (
          <div
            key={`${assignment.id}-${index}`}
            title={`${assignment.day} ${assignment.time || ""} — ${assignment.teacherName || "-"}`}
            className={`inline-flex items-center gap-2 rounded-[14px] border px-2.5 py-1.5 text-xs font-semibold ${baseClass}`}
          >
            <span>{assignment.day.slice(0, 3)}</span>
            <span>{icon}</span>
          </div>
        );
      })}
    </div>
  );
}

function ActiveScheduleBlock({
  assignments,
}: {
  assignments: StudentScheduleAssignment[];
}) {
  const sorted = sortAssignments(assignments);

  if (!sorted.length) {
    return (
      <div className="text-xs text-[var(--muted-foreground)]">
        Belum ada jadwal aktif
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {sorted.map((assignment, index) => (
        <div
          key={`${assignment.id}-${index}`}
          className="text-sm leading-6 text-[var(--foreground)]"
        >
          <span className="font-semibold">
            {assignment.day} {assignment.time}
          </span>
          <span className="text-[var(--muted-foreground)]">
            {" "}
            — {assignment.teacherName}
          </span>
        </div>
      ))}
    </div>
  );
}

function isDeletedStudent(item: StudentOperationalSnapshot) {
  const raw = item.record as Record<string, unknown>;
  return (
    Boolean(raw.isDeleted) ||
    String(raw.status || "").toLowerCase() === "deleted"
  );
}

export default function StudentListPage() {
  const [search, setSearch] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [tab, setTab] = useState<TabValue>("all");
  const [billingFilter, setBillingFilter] = useState<BillingGroup>("all");
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    "fullName" | "program" | "billingStatus" | "riskScore"
  >("fullName");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const [items, setItems] = useState<StudentOperationalSnapshotWithSchedules[]>(
    [],
  );
  const [source, setSource] = useState("unknown");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [totals, setTotals] = useState({
    totalStudents: 0,
    totalFiltered: 0,
    totalPages: 1,
  });

  const [summary, setSummary] = useState<StudentListSummary>({
    baseCount: 0,
    safeCount: 0,
    attentionCount: 0,
    criticalCount: 0,
    billingInactiveCount: 0,
  });

  const latestRequestRef = useRef(0);
  const hasInitializedSearchRef = useRef(false);

  useEffect(() => {
    if (!hasInitializedSearchRef.current) {
      hasInitializedSearchRef.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      const normalized = searchDraft.trim();

      setPage(1);
      setSelectedRowIds([]);
      setSearch((prev) => (prev === normalized ? prev : normalized));
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchDraft]);

  const loadStudents = useCallback(async () => {
    const requestId = latestRequestRef.current + 1;
    latestRequestRef.current = requestId;

    try {
      setIsLoading(true);
      setError("");

      const response = await getStudentsApi({
        page,
        pageSize: PAGE_SIZE,
        search,
        risk: tab,
        billing: billingFilter,
        sortKey,
        sortDirection,
      });

      if (latestRequestRef.current !== requestId) {
        return;
      }

      const rawItems =
        (response.operational || []) as StudentOperationalSnapshotWithSchedules[];
      const visibleItems = rawItems.filter((item) => !isDeletedStudent(item));
      const responseSummary = (response as unknown as {
        summary?: Partial<StudentListSummary>;
      }).summary;

      setItems(visibleItems);
      setSource(response.source || "unknown");
      setTotals({
        totalStudents: Number((response as any).totalStudents || 0),
        totalFiltered: Number(
          (response as any).totalFiltered || visibleItems.length,
        ),
        totalPages: Number((response as any).totalPages || 1),
      });
      setSummary({
        baseCount: Number(responseSummary?.baseCount || 0),
        safeCount: Number(responseSummary?.safeCount || 0),
        attentionCount: Number(responseSummary?.attentionCount || 0),
        criticalCount: Number(responseSummary?.criticalCount || 0),
        billingInactiveCount: Number(
          responseSummary?.billingInactiveCount || 0,
        ),
      });
    } catch (err) {
      if (latestRequestRef.current !== requestId) {
        return;
      }

      setError(err instanceof Error ? err.message : "Gagal memuat data siswa");
    } finally {
      if (latestRequestRef.current === requestId) {
        setIsLoading(false);
      }
    }
  }, [page, search, tab, billingFilter, sortKey, sortDirection]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const handleDeleteStudent = useCallback(
    async (item: StudentOperationalSnapshotWithSchedules) => {
      const studentName = item.record.fullName || item.record.id;
      const confirmed = window.confirm(
        `Hapus siswa "${studentName}"?\n\nData tidak dihapus permanen, tetapi dinonaktifkan dan disembunyikan dari daftar.`,
      );

      if (!confirmed) return;

      try {
        setDeletingId(item.record.id);
        setError("");

        const response = await fetch(`/api/students/${item.record.id}`, {
          method: "DELETE",
        });

        const json = (await response.json()) as {
          ok?: boolean;
          message?: string;
        };

        if (!response.ok || !json.ok) {
          throw new Error(json.message || "Gagal menghapus siswa.");
        }

        await loadStudents();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus siswa.");
      } finally {
        setDeletingId("");
      }
    },
    [loadStudents],
  );

  const allOnPageSelected =
    items.length > 0 &&
    items.every((item) => selectedRowIds.includes(item.record.id));

  const toggleRow = (id: string) => {
    setSelectedRowIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleAllOnPage = () => {
    if (allOnPageSelected) {
      setSelectedRowIds((prev) =>
        prev.filter((id) => !items.some((item) => item.record.id === id)),
      );
      return;
    }

    setSelectedRowIds((prev) => {
      const merged = new Set(prev);
      items.forEach((item) => merged.add(item.record.id));
      return Array.from(merged);
    });
  };

  const handleSort = (key: string) => {
    const nextKey = key as typeof sortKey;

    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      setPage(1);
      return;
    }

    setSortKey(nextKey);
    setSortDirection(nextKey === "riskScore" ? "desc" : "asc");
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setSearchDraft("");
    setTab("all");
    setBillingFilter("all");
    setPage(1);
    setSelectedRowIds([]);
    setSortKey("fullName");
    setSortDirection("asc");
  };

  const topCards = useMemo(
    () => [
      {
        key: "total",
        title: "Total Siswa",
        value: summary.baseCount,
        tone: "text-[var(--foreground)]",
        hint: `tampil ${totals.totalFiltered} data • dari ${totals.totalStudents} siswa`,
        onClick: () => {
          setTab("all");
          setPage(1);
        },
      },
      {
        key: "safe",
        title: "Aman",
        value: summary.safeCount,
        tone: "text-emerald-700",
        hint: "berdasarkan kehadiran",
        onClick: () => {
          setTab("safe");
          setPage(1);
        },
      },
      {
        key: "attention",
        title: "Perhatian",
        value: summary.attentionCount,
        tone: "text-amber-700",
        hint: "attendance perlu dipantau",
        onClick: () => {
          setTab("attention");
          setPage(1);
        },
      },
      {
        key: "critical",
        title: "Kritis",
        value: summary.criticalCount,
        tone: "text-red-700",
        hint: "prioritas follow up",
        onClick: () => {
          setTab("critical");
          setPage(1);
        },
      },
      {
        key: "billing",
        title: "Belum / Tidak Aktif",
        value: summary.billingInactiveCount,
        tone: "text-rose-700",
        hint: "status billing non-aktif",
        onClick: () => {
          setBillingFilter("unpaid");
          setPage(1);
        },
      },
    ],
    [summary, totals.totalFiltered, totals.totalStudents],
  );

  const columns: AdvancedTableColumn<StudentOperationalSnapshotWithSchedules>[] =
    [
      {
        key: "fullName",
        label: "Nama Siswa",
        sortable: true,
        render: (item) => {
          const displayedId = getDisplayedStudentId(item);

          return (
            <div className="min-w-[220px]">
              <Link
                href={`/admin/siswa/${item.record.id}`}
                className="font-semibold text-[var(--foreground)] transition-colors hover:text-[var(--brand-primary-strong)] hover:underline"
              >
                {item.record.fullName}
              </Link>

              <p className="mt-1 text-xs leading-5 text-[var(--muted-foreground)]">
                {displayedId} • {item.record.program || "-"}
              </p>
            </div>
          );
        },
      },
      {
        key: "program",
        label: "Jadwal Aktif",
        sortable: true,
        render: (item) => (
          <div className="min-w-[220px]">
            <ActiveScheduleBlock assignments={item.activeSchedules || []} />
          </div>
        ),
      },
      {
        key: "riskScore",
        label: "Absensi",
        sortable: true,
        render: (item) => (
          <div className="min-w-[210px]">
            <DayAttendanceChips
              item={item}
              assignments={item.activeSchedules || []}
            />
          </div>
        ),
      },
      {
        key: "billingStatus",
        label: "Bayar",
        sortable: true,
        render: (item) => (
          <div className="min-w-[180px]">
            <div
              title={getPaymentHint(item)}
              className="inline-flex flex-col gap-1"
            >
              <span
                className={`inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold ${getPaymentTone(item)}`}
              >
                {getPaymentLabel(item)}
              </span>
              <span className="text-[11px] leading-4 text-[var(--muted-foreground)]">
                {getPaymentSubtext(item)}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: "actions",
        label: "Aksi",
        render: (item) => (
          <div className="flex items-center justify-end gap-2">
            <RowActions
              label=""
              actions={[
                {
                  label: "Lihat Detail",
                  href: `/admin/siswa/${item.record.id}`,
                },
                {
                  label: "Atur Jadwal",
                  href: `/admin/siswa/${item.record.id}`,
                },
                {
                  label: "Pembayaran",
                  href: `/admin/payments?studentId=${encodeURIComponent(
                    item.record.id,
                  )}&fullName=${encodeURIComponent(
                    item.record.fullName || "",
                  )}&program=${encodeURIComponent(item.record.program || "")}`,
                },
                {
                  label: "Kirim Reminder",
                  href: `/admin/reminders?studentId=${encodeURIComponent(
                    item.record.id,
                  )}&fullName=${encodeURIComponent(
                    item.record.fullName || "",
                  )}&program=${encodeURIComponent(item.record.program || "")}`,
                },
              ]}
            />

            <button
              type="button"
              onClick={() => void handleDeleteStudent(item)}
              disabled={deletingId === item.record.id}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
              title="Hapus siswa"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ];

  return (
    <DashboardShell>
      <Topbar
        title="Data Siswa"
        subtitle={`Fokus pada jadwal aktif, absensi, dan pembayaran. Source: ${source}.`}
      />

      {isLoading ? (
        <LoadingState title="Memuat data siswa" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat data siswa"
          description={error}
          onAction={() => void loadStudents()}
        />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {topCards.map((card) => (
              <button
                key={card.key}
                type="button"
                onClick={card.onClick}
                className="text-left"
              >
                <PremiumCard className="h-full transition hover:-translate-y-[1px] hover:shadow-sm">
                  <PremiumCardBody className="py-4">
                    <p className={`text-xs font-medium ${card.tone}`}>
                      {card.title}
                    </p>
                    <h3 className={`mt-2 text-2xl font-semibold ${card.tone}`}>
                      {card.value}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                      {card.hint}
                    </p>
                  </PremiumCardBody>
                </PremiumCard>
              </button>
            ))}
          </div>

          <div className="mt-5">
            <TableToolbar
              title="Daftar Siswa"
              description="Kelola jadwal aktif, lihat absensi, pantau status pembayaran, dan hapus siswa secara aman."
              searchValue={searchDraft}
              onSearchChange={(value) => setSearchDraft(value)}
              primaryAction={
                <div className="flex flex-wrap gap-2.5">
                  <Link href="/admin/siswa/tambah">
                    <Button type="button">
                      <Plus className="h-4 w-4" />
                      Tambah Siswa
                    </Button>
                  </Link>

                  <Link href="/admin/siswa/import-revisi">
                    <Button variant="secondary">
                      <Download className="h-4 w-4" />
                      Import Data
                    </Button>
                  </Link>
                </div>
              }
              secondaryAction={
                <div className="flex flex-wrap gap-2.5">
                  <Button variant="secondary" onClick={resetFilters}>
                    <RotateCcw className="h-4 w-4" />
                    Reset
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void loadStudents()}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Refresh
                  </Button>
                  <Button variant="secondary">
                    <Download className="h-4 w-4" />
                    Export
                  </Button>
                </div>
              }
            >
              <div className="flex flex-col gap-3">
                <SegmentedTabs
                  items={[
                    { value: "all", label: "Semua" },
                    { value: "safe", label: `Aman (${summary.safeCount})` },
                    {
                      value: "attention",
                      label: `Perhatian (${summary.attentionCount})`,
                    },
                    {
                      value: "critical",
                      label: `Kritis (${summary.criticalCount})`,
                    },
                  ]}
                  value={tab}
                  onChange={(v) => {
                    setTab(v as TabValue);
                    setPage(1);
                    setSelectedRowIds([]);
                  }}
                />

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["all", "Semua Billing"],
                      ["unpaid", "Belum Bayar"],
                      ["active", "Aktif"],
                      ["expiring", "Hampir Habis"],
                      ["expired", "Expired"],
                    ] as Array<[BillingGroup, string]>
                  ).map(([value, label]) => {
                    const active = billingFilter === value;

                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setBillingFilter(value);
                          setPage(1);
                          setSelectedRowIds([]);
                        }}
                        className={
                          active
                            ? "inline-flex items-center rounded-full border border-[rgba(37,134,154,0.24)] bg-[rgba(37,134,154,0.1)] px-4 py-2 text-sm font-medium text-[var(--brand-primary-strong)]"
                            : "inline-flex items-center rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--muted-foreground)]"
                        }
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="text-xs text-[var(--muted-foreground)]">
                  Kategori Aman / Perhatian / Kritis dibaca minimal dari
                  kehadiran, sedangkan keterangan bayar memakai tanggal bayar
                  bisnis terakhir, bukan urutan input terakhir.
                </div>
              </div>
            </TableToolbar>
          </div>

          <div className="mt-5">
            <AdvancedTable
              columns={columns}
              data={items}
              rowKey={(row) => row.record.id}
              selectedRowIds={selectedRowIds}
              onToggleRow={toggleRow}
              onToggleAll={toggleAllOnPage}
              allSelected={allOnPageSelected}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={handleSort}
            />
          </div>

          <div className="mt-5">
            <TablePagination
              currentPage={page}
              totalPages={totals.totalPages}
              totalItems={totals.totalFiltered}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </>
      )}
    </DashboardShell>
  );
}