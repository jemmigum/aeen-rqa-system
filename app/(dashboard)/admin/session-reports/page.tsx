"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, RefreshCcw } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { TableToolbar } from "@/components/data-table/table-toolbar";
import { SegmentedTabs } from "@/components/filters/segmented-tabs";
import { FilterChip } from "@/components/filters/filter-chip";
import {
  AdvancedTable,
  type AdvancedTableColumn,
} from "@/components/data-table/advanced-table";
import { TablePagination } from "@/components/data-table/table-pagination";
import { StatusPill } from "@/components/data-table/status-pill";
import { RowActions } from "@/components/data-table/row-actions";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import type { SessionMonitoringRow } from "@/types/session-monitoring";
import { getAdminSessionMonitoringApi, getAdminSessionReportsApi } from "@/lib/api/session-monitoring";

type TabValue = "all" | "healthy" | "attention" | "critical";
type SortDirection = "asc" | "desc";
const PAGE_SIZE = 8;

export default function AdminSessionReportsPage() {
  const [items, setItems] = useState<SessionMonitoringRow[]>([]);
  const [summary, setSummary] = useState<{
    honorEligibleSessions: number;
    honorPendingSessions: number;
    totalSessions: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<TabValue>("all");
  const [disciplineFilter, setDisciplineFilter] = useState<
    "all" | "on_time" | "late" | "missing"
  >("all");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<keyof SessionMonitoringRow>("scheduledDate");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const loadReports = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const [reportResponse, monitoringResponse] = await Promise.all([
        getAdminSessionReportsApi(),
        getAdminSessionMonitoringApi(),
      ]);

      setItems(reportResponse.items);
      setSummary({
        honorEligibleSessions: monitoringResponse.data.summary.honorEligibleSessions,
        honorPendingSessions: monitoringResponse.data.summary.honorPendingSessions,
        totalSessions: monitoringResponse.data.summary.totalSessions,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat session reports admin"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const filteredItems = useMemo(() => {
    let result = [...items];

    if (search.trim()) {
      const keyword = search.toLowerCase();
      result = result.filter((item) =>
        [
          item.className,
          item.teacherName,
          item.scheduledDate,
          item.scheduledTime,
          item.primaryReason,
          item.healthLevel,
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword)
      );
    }

    if (tab === "healthy") {
      result = result.filter((item) => item.healthLevel === "Sehat");
    }

    if (tab === "attention") {
      result = result.filter((item) => item.healthLevel === "Perlu Perhatian");
    }

    if (tab === "critical") {
      result = result.filter((item) => item.healthLevel === "Kritis");
    }

    if (disciplineFilter !== "all") {
      result = result.filter(
        (item) => item.reportDisciplineStatus === disciplineFilter
      );
    }

    result.sort((a, b) => {
      const aValue = String(a[sortKey] ?? "");
      const bValue = String(b[sortKey] ?? "");
      const compare = aValue.localeCompare(bValue, "id", {
        sensitivity: "base",
      });

      return sortDirection === "asc" ? compare : -compare;
    });

    return result;
  }, [items, search, tab, disciplineFilter, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));

  const paginatedItems = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, page]);

  const handleSort = (key: string) => {
    const nextKey = key as keyof SessionMonitoringRow;
    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setSortDirection("asc");
  };

  const columns: AdvancedTableColumn<SessionMonitoringRow>[] = [
    {
      key: "className",
      label: "Sesi / Kelas",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">{item.className}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {item.scheduledDate} • {item.scheduledTime}
          </p>
        </div>
      ),
    },
    {
      key: "teacherName",
      label: "Guru",
      sortable: true,
      render: (item) => (
        <div>
          <p>{item.teacherName}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{item.teacherId}</p>
        </div>
      ),
    },
    {
      key: "healthLevel",
      label: "Health",
      sortable: true,
      render: (item) => <StatusPill value={item.healthLevel} />,
    },
    {
      key: "reportDisciplineStatus",
      label: "Discipline",
      sortable: true,
      render: (item) => <StatusPill value={item.reportDisciplineStatus} />,
    },
    {
      key: "honorEligible",
      label: "Honor",
      sortable: true,
      render: (item) => (
        <div>
          <StatusPill value={item.honorEligible ? "Eligible" : "Pending"} />
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            Unit: {item.honorUnitCount}
          </p>
        </div>
      ),
    },
    {
      key: "totalStudentsPresent",
      label: "Present / Absent",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">
            {item.totalStudentsPresent} / {item.totalStudentsAbsent}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            No setoran: {item.totalPresentNoSetoran}
          </p>
        </div>
      ),
    },
    {
      key: "primaryReason",
      label: "Insight",
      render: (item) => (
        <p className="text-sm text-[var(--muted-foreground)]">{item.primaryReason}</p>
      ),
    },
    {
      key: "actions",
      label: "Aksi",
      render: (item) => (
        <RowActions
          actions={[
            { label: "Lihat Detail", href: `/admin/session-reports/${item.id}` },
            { label: "Reminder Guru" },
            { label: "Hold Honor", tone: "danger" },
          ]}
        />
      ),
    },
  ];

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Session Reports"
          subtitle="Memuat daftar session report admin."
        />
        <LoadingState title="Memuat session reports" />
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell>
        <Topbar
          title="Session Reports"
          subtitle="Daftar semua session report untuk admin."
        />
        <ErrorState
          title="Gagal memuat session reports"
          description={error}
          onAction={() => void loadReports()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Session Reports"
        subtitle="Daftar seluruh session report untuk membaca status kesehatan sesi, disiplin laporan, dan honor."
      />

      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <PremiumCard>
          <PremiumCardBody className="pt-5">
            <p className="text-sm text-[var(--muted-foreground)]">Total Sessions</p>
            <p className="mt-2 text-3xl font-semibold">{summary?.totalSessions || 0}</p>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardBody className="pt-5">
            <p className="text-sm text-[var(--muted-foreground)]">Honor Eligible</p>
            <p className="mt-2 text-3xl font-semibold">
              {summary?.honorEligibleSessions || 0}
            </p>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardBody className="pt-5">
            <p className="text-sm text-[var(--muted-foreground)]">Honor Pending</p>
            <p className="mt-2 text-3xl font-semibold">
              {summary?.honorPendingSessions || 0}
            </p>
          </PremiumCardBody>
        </PremiumCard>
      </div>

      <TableToolbar
        title="Admin Session Reports"
        description="Gunakan halaman ini untuk menilai kesehatan sesi, disiplin guru, dan sesi yang perlu tindakan."
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        primaryAction={
          <Link href="/admin">
            <Button variant="secondary">
              <RefreshCcw className="h-4 w-4" />
              Dashboard
            </Button>
          </Link>
        }
        secondaryAction={
          <Button variant="secondary">
            <Download className="h-4 w-4" />
            Export
          </Button>
        }
      >
        <SegmentedTabs
          items={[
            { value: "all", label: "Semua", count: items.length },
            {
              value: "healthy",
              label: "Sehat",
              count: items.filter((item) => item.healthLevel === "Sehat").length,
            },
            {
              value: "attention",
              label: "Perlu Perhatian",
              count: items.filter((item) => item.healthLevel === "Perlu Perhatian").length,
            },
            {
              value: "critical",
              label: "Kritis",
              count: items.filter((item) => item.healthLevel === "Kritis").length,
            },
          ]}
          value={tab}
          onChange={(value) => {
            setTab(value as TabValue);
            setPage(1);
          }}
        />

        <div className="flex flex-wrap gap-2">
          <FilterChip
            label="Semua Discipline"
            active={disciplineFilter === "all"}
            onClick={() => {
              setDisciplineFilter("all");
              setPage(1);
            }}
          />
          <FilterChip
            label="On Time"
            active={disciplineFilter === "on_time"}
            onClick={() => {
              setDisciplineFilter("on_time");
              setPage(1);
            }}
          />
          <FilterChip
            label="Late"
            active={disciplineFilter === "late"}
            onClick={() => {
              setDisciplineFilter("late");
              setPage(1);
            }}
          />
          <FilterChip
            label="Missing"
            active={disciplineFilter === "missing"}
            onClick={() => {
              setDisciplineFilter("missing");
              setPage(1);
            }}
          />
        </div>
      </TableToolbar>

      <div className="mt-5">
        <AdvancedTable
          columns={columns}
          data={paginatedItems}
          rowKey={(row) => row.id}
          selectable={false}
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSort={handleSort}
        />
      </div>

      <div className="mt-5">
        <TablePagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={filteredItems.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </DashboardShell>
  );
}