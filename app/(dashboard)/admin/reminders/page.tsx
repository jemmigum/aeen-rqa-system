"use client";

export const dynamic = "force-dynamic";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BellRing,
  RefreshCcw,
  Send,
  ShieldAlert,
  Siren,
  CheckCircle2,
  XCircle,
  Activity,
  Clock3,
  RotateCcw,
  StopCircle,
  HandCoins,
  WalletCards,
  Search,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { KpiCard } from "@/components/dashboard/premium/kpi-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { TableToolbar } from "@/components/data-table/table-toolbar";
import { SegmentedTabs } from "@/components/filters/segmented-tabs";
import { FilterChip } from "@/components/filters/filter-chip";
import {
  AdvancedTable,
  type AdvancedTableColumn,
} from "@/components/data-table/advanced-table";
import { TablePagination } from "@/components/data-table/table-pagination";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import type { ReminderQueueItem } from "@/types/reminder";
import {
  cancelReminderApi,
  getRemindersApi,
  manualSendReminderApi,
  retryReminderApi,
  runRemindersApi,
} from "@/lib/api/reminders";

type ReminderTab =
  | "all"
  | "cash-priority"
  | "due-now"
  | "critical"
  | "high"
  | "medium-low";

type SortDirection = "asc" | "desc";

type StatusFilter =
  | "all"
  | "queued"
  | "processing"
  | "sent"
  | "failed"
  | "cancelled";

type ReminderQueueItemLoose = ReminderQueueItem & {
  studentId?: string;
  fullName?: string;
  program?: string;
  targetId?: string;
  sourceId?: string;
  invoiceId?: string;
  memberId?: string;
  parentId?: string;
  targetPhone?: string;
};

const PAGE_SIZE = 8;

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatCurrency(value?: number) {
  if (typeof value !== "number") return "-";
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

function normalizeText(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

function getPriorityRank(value: string) {
  if (value === "critical") return 4;
  if (value === "high") return 3;
  if (value === "medium") return 2;
  return 1;
}

function isDueNow(item: ReminderQueueItem) {
  const date = new Date(item.scheduledAtSort || item.scheduledAt);
  if (Number.isNaN(date.getTime())) return true;
  return date.getTime() <= Date.now();
}

function isCashPriority(item: ReminderQueueItem) {
  if (item.sourceType !== "invoice") return false;

  if (item.type === "invoice_overdue") return true;
  if (item.type === "invoice_due_today") return true;

  return isDueNow(item) && item.status === "queued";
}

function reminderMatchesStudentContext(
  item: ReminderQueueItem,
  context: {
    studentId?: string;
    fullName?: string;
    program?: string;
  },
) {
  const looseItem = item as ReminderQueueItemLoose;
  const studentId = normalizeText(context.studentId);
  const fullName = normalizeText(context.fullName);
  const program = normalizeText(context.program);

  if (!studentId && !fullName && !program) return true;

  const haystack = [
    item.id,
    item.targetName,
    item.type,
    item.title,
    item.message,
    item.priority,
    item.status,
    item.targetType,
    item.sourceType,
    item.sourceLabel,
    item.actionLabel || "",
    item.reasonLabel || "",
    item.reasonCode || "",
    looseItem.studentId || "",
    looseItem.fullName || "",
    looseItem.program || "",
    looseItem.targetId || "",
    looseItem.sourceId || "",
    looseItem.invoiceId || "",
    looseItem.memberId || "",
    looseItem.parentId || "",
    looseItem.targetPhone || "",
  ]
    .join(" ")
    .toLowerCase();

  const matchesStudentId = studentId ? haystack.includes(studentId) : true;
  const matchesFullName = fullName ? haystack.includes(fullName) : true;
  const matchesProgram = program ? haystack.includes(program) : true;

  if (studentId) {
    return matchesStudentId;
  }

  return matchesFullName && matchesProgram;
}

function ReminderCenterPageContent() {
  const searchParams = useSearchParams();

  const studentIdFromQuery = searchParams.get("studentId") || "";
  const fullNameFromQuery = searchParams.get("fullName") || "";
  const programFromQuery = searchParams.get("program") || "";

  const [items, setItems] = useState<ReminderQueueItem[]>([]);
  const [source, setSource] = useState("unknown");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<ReminderTab>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    | "scheduledAt"
    | "priority"
    | "targetName"
    | "status"
    | "sourceType"
    | "reasonLabel"
  >("priority");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState("");
  const [error, setError] = useState("");

  const queryContextActive = Boolean(studentIdFromQuery || fullNameFromQuery);

  const loadReminders = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getRemindersApi();
      setItems(response.items);
      setSource(response.source);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat reminder queue",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRunQueue = useCallback(async () => {
    try {
      setIsRunning(true);
      setError("");
      await runRemindersApi();
      await loadReminders();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menjalankan reminder queue",
      );
    } finally {
      setIsRunning(false);
    }
  }, [loadReminders]);

  const handleCancel = useCallback(
    async (id: string) => {
      try {
        setActionLoadingId(id);
        setError("");
        await cancelReminderApi(id);
        await loadReminders();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal membatalkan reminder",
        );
      } finally {
        setActionLoadingId("");
      }
    },
    [loadReminders],
  );

  const handleRetry = useCallback(
    async (id: string) => {
      try {
        setActionLoadingId(id);
        setError("");
        await retryReminderApi(id);
        await loadReminders();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal retry reminder");
      } finally {
        setActionLoadingId("");
      }
    },
    [loadReminders],
  );

  const handleManualSend = useCallback(
    async (id: string) => {
      try {
        setActionLoadingId(id);
        setError("");
        await manualSendReminderApi(id);
        await loadReminders();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal kirim reminder manual",
        );
      } finally {
        setActionLoadingId("");
      }
    },
    [loadReminders],
  );

  useEffect(() => {
    void loadReminders();
  }, [loadReminders]);

  useEffect(() => {
    if (!queryContextActive) return;

    const keyword =
      studentIdFromQuery || fullNameFromQuery || programFromQuery || "";
    setSearch(keyword);
    setPage(1);
  }, [
    queryContextActive,
    studentIdFromQuery,
    fullNameFromQuery,
    programFromQuery,
  ]);

  const filteredItems = useMemo(() => {
    let result = [...items];

    if (queryContextActive) {
      result = result.filter((item) =>
        reminderMatchesStudentContext(item, {
          studentId: studentIdFromQuery,
          fullName: fullNameFromQuery,
          program: programFromQuery,
        }),
      );
    }

    if (search.trim()) {
      const keyword = search.toLowerCase();
      result = result.filter((item) =>
        [
          item.id,
          item.targetName,
          item.type,
          item.title,
          item.message,
          item.priority,
          item.status,
          item.targetType,
          item.sourceType,
          item.sourceLabel,
          item.actionLabel || "",
          item.reasonLabel || "",
          item.reasonCode || "",
          (item as ReminderQueueItemLoose).studentId || "",
          (item as ReminderQueueItemLoose).fullName || "",
          (item as ReminderQueueItemLoose).program || "",
          (item as ReminderQueueItemLoose).targetId || "",
          (item as ReminderQueueItemLoose).sourceId || "",
          (item as ReminderQueueItemLoose).invoiceId || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword),
      );
    }

    if (tab === "cash-priority") {
      result = result.filter((item) => isCashPriority(item));
    }

    if (tab === "due-now") {
      result = result.filter((item) => isDueNow(item));
    }

    if (tab === "critical") {
      result = result.filter((item) => item.priority === "critical");
    }

    if (tab === "high") {
      result = result.filter((item) => item.priority === "high");
    }

    if (tab === "medium-low") {
      result = result.filter(
        (item) => item.priority === "medium" || item.priority === "low",
      );
    }

    if (statusFilter !== "all") {
      result = result.filter((item) => item.status === statusFilter);
    }

    result.sort((a, b) => {
      let compare = 0;

      if (sortKey === "priority") {
        compare = getPriorityRank(a.priority) - getPriorityRank(b.priority);
      } else {
        const left =
          sortKey === "reasonLabel"
            ? a.reasonLabel || ""
            : String(a[sortKey] || "");
        const right =
          sortKey === "reasonLabel"
            ? b.reasonLabel || ""
            : String(b[sortKey] || "");

        compare = String(left).localeCompare(String(right), "id", {
          sensitivity: "base",
        });
      }

      return sortDirection === "asc" ? compare : -compare;
    });

    return result;
  }, [
    items,
    search,
    tab,
    statusFilter,
    sortKey,
    sortDirection,
    queryContextActive,
    studentIdFromQuery,
    fullNameFromQuery,
    programFromQuery,
  ]);

  const contextQueuedItems = useMemo(() => {
    return filteredItems.filter((item) => item.status === "queued");
  }, [filteredItems]);

  const focusedPrimaryItem = useMemo(() => {
    const queuedDueNow = filteredItems.filter(
      (item) => item.status === "queued" && isDueNow(item),
    );

    if (queuedDueNow.length) {
      return [...queuedDueNow].sort((a, b) => {
        const priorityDiff =
          getPriorityRank(b.priority) - getPriorityRank(a.priority);
        if (priorityDiff !== 0) return priorityDiff;

        const aTime = new Date(a.scheduledAtSort || a.scheduledAt).getTime();
        const bTime = new Date(b.scheduledAtSort || b.scheduledAt).getTime();
        return aTime - bTime;
      })[0];
    }

    if (contextQueuedItems.length) {
      return [...contextQueuedItems].sort((a, b) => {
        const priorityDiff =
          getPriorityRank(b.priority) - getPriorityRank(a.priority);
        if (priorityDiff !== 0) return priorityDiff;

        const aTime = new Date(a.scheduledAtSort || a.scheduledAt).getTime();
        const bTime = new Date(b.scheduledAtSort || b.scheduledAt).getTime();
        return aTime - bTime;
      })[0];
    }

    return filteredItems[0] || null;
  }, [filteredItems, contextQueuedItems]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));

  const paginatedItems = useMemo(() => {
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredItems.slice(start, start + PAGE_SIZE);
  }, [filteredItems, page, totalPages]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const handleSort = (key: string) => {
    const nextKey = key as typeof sortKey;

    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }

    setSortKey(nextKey);
    setSortDirection(nextKey === "priority" ? "desc" : "asc");
  };

  const queued = items.filter((item) => item.status === "queued").length;
  const processing = items.filter((item) => item.status === "processing").length;
  const sent = items.filter((item) => item.status === "sent").length;
  const failed = items.filter((item) => item.status === "failed").length;
  const cancelled = items.filter((item) => item.status === "cancelled").length;
  const dueNowCount = items.filter((item) => isDueNow(item)).length;
  const critical = items.filter((item) => item.priority === "critical").length;
  const overdueCount = items.filter(
    (item) => item.type === "invoice_overdue",
  ).length;
  const cashPriorityCount = items.filter((item) => isCashPriority(item)).length;
  const cashOutstanding = items
    .filter((item) => isCashPriority(item))
    .reduce((total, item) => total + Number(item.outstandingAmount || 0), 0);

  const contextQueuedCount = filteredItems.filter(
    (item) => item.status === "queued",
  ).length;
  const contextDueNowCount = filteredItems.filter((item) => isDueNow(item)).length;
  const contextSentCount = filteredItems.filter((item) => item.status === "sent").length;
  const contextCriticalCount = filteredItems.filter(
    (item) => item.priority === "critical",
  ).length;

  const columns: AdvancedTableColumn<ReminderQueueItem>[] = [
    {
      key: "targetName",
      label: "Target",
      sortable: true,
      render: (item) => {
        const looseItem = item as ReminderQueueItemLoose;

        return (
          <div>
            <p className="font-medium">{item.targetName}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {item.targetType} • {item.type}
            </p>
            {looseItem.studentId ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                {looseItem.studentId}
                {looseItem.program ? ` • ${looseItem.program}` : ""}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "sourceType",
      label: "Source",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">{item.sourceType}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {item.sourceLabel}
          </p>
        </div>
      ),
    },
    {
      key: "reasonLabel",
      label: "Reason",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">{item.reasonLabel || "-"}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {item.reasonCode || "-"}
          </p>
        </div>
      ),
    },
    {
      key: "priority",
      label: "Priority",
      sortable: true,
      render: (item) => (
        <div className="space-y-1">
          <StatusPill value={item.priority} />
          {isCashPriority(item) ? (
            <p className="text-[11px] font-medium text-amber-600">
              Cash priority
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "scheduledAt",
      label: "Scheduled",
      sortable: true,
      render: (item) => (
        <div>
          <p>{formatDateTime(item.scheduledAt)}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Channel: {item.channel.join(", ") || "-"}
          </p>
          {typeof item.outstandingAmount === "number" ? (
            <p className="text-xs text-[var(--muted-foreground)]">
              Outstanding: {formatCurrency(item.outstandingAmount)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => (
        <div>
          <StatusPill value={item.status} />
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            Attempt: {item.attemptCount || 0}
          </p>
        </div>
      ),
    },
    {
      key: "message",
      label: "Pesan & Aksi",
      render: (item) => (
        <div className="space-y-2">
          <div>
            <p className="font-medium">{item.title}</p>
            <p className="text-sm leading-6 text-[var(--muted-foreground)]">
              {item.message}
            </p>
            {item.actionLabel ? (
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                Aksi: {item.actionLabel}
              </p>
            ) : null}
            {item.lastError ? (
              <p className="mt-1 text-xs text-red-600">
                Error: {item.lastError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {item.status !== "cancelled" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => void handleManualSend(item.id)}
                disabled={actionLoadingId === item.id}
              >
                <Send className="h-4 w-4" />
                {actionLoadingId === item.id ? "Memproses..." : "Manual Send"}
              </Button>
            ) : null}

            {item.status !== "cancelled" && item.status !== "sent" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => void handleCancel(item.id)}
                disabled={actionLoadingId === item.id}
              >
                <StopCircle className="h-4 w-4" />
                {actionLoadingId === item.id ? "Memproses..." : "Cancel"}
              </Button>
            ) : null}

            {item.status === "failed" || item.status === "cancelled" ? (
              <Button
                type="button"
                onClick={() => void handleRetry(item.id)}
                disabled={actionLoadingId === item.id}
              >
                <RotateCcw className="h-4 w-4" />
                {actionLoadingId === item.id ? "Memproses..." : "Retry"}
              </Button>
            ) : null}
          </div>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar
          title="Reminder Center"
          subtitle={`Queue reminder operasional aktif. Source: ${source}.`}
        />
        <LoadingState title="Memuat reminder queue" />
      </DashboardShell>
    );
  }

  if (error && !items.length) {
    return (
      <DashboardShell>
        <Topbar
          title="Reminder Center"
          subtitle={`Queue reminder operasional aktif. Source: ${source}.`}
        />
        <ErrorState
          title="Gagal memuat reminder queue"
          description={error}
          onAction={() => void loadReminders()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Reminder Center"
        subtitle={`Queue reminder operasional aktif. Source: ${source}.`}
      />

      <div className="space-y-5">
        {queryContextActive ? (
          <div className="rounded-[20px] border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.06)] px-4 py-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--brand-primary-strong)]">
                  Konteks siswa aktif
                </p>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Reminder Center sedang difokuskan ke{" "}
                  <span className="font-medium text-[var(--foreground)]">
                    {fullNameFromQuery || studentIdFromQuery}
                  </span>
                  {studentIdFromQuery ? ` • ${studentIdFromQuery}` : ""}
                  {programFromQuery ? ` • ${programFromQuery}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {focusedPrimaryItem ? (
                  <Button
                    onClick={() => void handleManualSend(focusedPrimaryItem.id)}
                    disabled={actionLoadingId === focusedPrimaryItem.id}
                  >
                    <Send className="h-4 w-4" />
                    {actionLoadingId === focusedPrimaryItem.id
                      ? "Mengirim..."
                      : "Kirim Reminder Siswa Ini"}
                  </Button>
                ) : null}

                <Link href="/admin/reminders">
                  <Button variant="secondary">
                    <X className="h-4 w-4" />
                    Lepas konteks
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        {queryContextActive ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Reminder Siswa Ini"
              value={String(filteredItems.length)}
              helper="Total item sesuai konteks"
              icon={<BellRing className="h-5 w-5" />}
            />
            <KpiCard
              title="Queued"
              value={String(contextQueuedCount)}
              helper="Siap dikirim"
              icon={<Clock3 className="h-5 w-5" />}
              tone="warning"
            />
            <KpiCard
              title="Due Now"
              value={String(contextDueNowCount)}
              helper="Sudah waktunya follow-up"
              icon={<Send className="h-5 w-5" />}
              tone="warning"
            />
            <KpiCard
              title="Critical"
              value={String(contextCriticalCount)}
              helper="Butuh perhatian cepat"
              icon={<Siren className="h-5 w-5" />}
              tone="danger"
            />
          </div>
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                title="Due Now"
                value={String(dueNowCount)}
                helper="Sudah waktunya dikirim"
                icon={<Clock3 className="h-5 w-5" />}
                tone="warning"
              />
              <KpiCard
                title="Cash Priority"
                value={String(cashPriorityCount)}
                helper="Target tagihan aktif"
                icon={<HandCoins className="h-5 w-5" />}
                tone="warning"
              />
              <KpiCard
                title="Critical"
                value={String(critical)}
                helper="Perlu tindakan cepat"
                icon={<Siren className="h-5 w-5" />}
                tone="danger"
              />
              <KpiCard
                title="Overdue Invoice"
                value={String(overdueCount)}
                helper="Prioritas cash collection"
                icon={<ShieldAlert className="h-5 w-5" />}
                tone="danger"
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-5">
              <KpiCard
                title="Queued"
                value={String(queued)}
                helper="Masih menunggu proses"
                icon={<BellRing className="h-5 w-5" />}
              />
              <KpiCard
                title="Processing"
                value={String(processing)}
                helper="Sedang diproses"
                icon={<Activity className="h-5 w-5" />}
              />
              <KpiCard
                title="Sent"
                value={String(sent)}
                helper="Sudah diproses"
                icon={<CheckCircle2 className="h-5 w-5" />}
                tone="success"
              />
              <KpiCard
                title="Failed"
                value={String(failed)}
                helper="Perlu pengecekan"
                icon={<XCircle className="h-5 w-5" />}
                tone="danger"
              />
              <KpiCard
                title="Outstanding"
                value={formatCurrency(cashOutstanding)}
                helper="Nominal cash priority"
                icon={<WalletCards className="h-5 w-5" />}
              />
            </div>
          </>
        )}

        {queryContextActive ? (
          <PremiumCard>
            <PremiumCardHeader
              eyebrow="Fokus Siswa"
              title="Reminder langsung terkunci ke siswa yang dipilih"
              description="Admin tidak perlu mencari ulang dari seluruh queue. Gunakan kirim cepat untuk item reminder paling relevan."
            />
            <PremiumCardBody className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="font-medium text-[var(--foreground)]">
                    Target aktif
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    {fullNameFromQuery || "-"}
                    {studentIdFromQuery ? ` • ${studentIdFromQuery}` : ""}
                    {programFromQuery ? ` • ${programFromQuery}` : ""}
                  </p>
                </div>

                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="font-medium text-[var(--foreground)]">
                    Snapshot queue
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    {filteredItems.length} item ditemukan, {contextQueuedCount} queued,{" "}
                    {contextSentCount} sudah sent.
                  </p>
                </div>
              </div>

              {focusedPrimaryItem ? (
                <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-amber-700">
                        Reminder utama untuk siswa ini
                      </p>
                      <p className="mt-1 text-base font-medium text-[var(--foreground)]">
                        {focusedPrimaryItem.title}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                        {focusedPrimaryItem.message}
                      </p>
                      <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                        Scheduled: {formatDateTime(focusedPrimaryItem.scheduledAt)} •
                        Priority: {focusedPrimaryItem.priority} • Status:{" "}
                        {focusedPrimaryItem.status}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <Button
                        onClick={() => void handleManualSend(focusedPrimaryItem.id)}
                        disabled={actionLoadingId === focusedPrimaryItem.id}
                      >
                        <Send className="h-4 w-4" />
                        {actionLoadingId === focusedPrimaryItem.id
                          ? "Mengirim..."
                          : "Kirim Sekarang"}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                  Belum ada item reminder yang cocok dengan konteks siswa ini.
                  Coba refresh queue atau lepas konteks untuk melihat semua item.
                </div>
              )}
            </PremiumCardBody>
          </PremiumCard>
        ) : (
          <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Cash Collection Logic"
                title="Reminder untuk cashflow, bukan hanya notifikasi"
                description="Fokus utama admin adalah invoice overdue, jatuh tempo hari ini, dan queue tagihan yang sudah due now."
              />
              <PremiumCardBody className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[20px] bg-red-50 p-4">
                  <p className="font-medium text-red-700">Cash priority</p>
                  <p className="mt-2 text-sm leading-6 text-red-700/90">
                    Item cash priority harus dipantau harian karena berdampak
                    langsung ke cashflow.
                  </p>
                </div>
                <div className="rounded-[20px] bg-amber-50 p-4">
                  <p className="font-medium text-amber-700">Manual send</p>
                  <p className="mt-2 text-sm leading-6 text-amber-700/90">
                    Gunakan manual send untuk follow-up langsung tanpa menunggu
                    run harian.
                  </p>
                </div>
                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Run queue</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Rebuild menyusun queue terbaru. Run memproses item queued
                    yang sudah waktunya.
                  </p>
                </div>
                <div className="rounded-[20px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Portal ortu</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Hasil dashboard reminder sekarang juga bisa dibaca dari inbox
                    siswa/ortu.
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Queue Actions"
                title="Aksi cepat"
                description="Kontrol ritme reminder harian."
              />
              <PremiumCardBody className="flex flex-wrap gap-2.5">
                <Button variant="secondary" onClick={() => void loadReminders()}>
                  <RefreshCcw className="h-4 w-4" />
                  Refresh
                </Button>
                <Button onClick={() => void handleRunQueue()} disabled={isRunning}>
                  <Send className="h-4 w-4" />
                  {isRunning ? "Menjalankan..." : "Rebuild + Run Queue"}
                </Button>
              </PremiumCardBody>
            </PremiumCard>
          </div>
        )}

        <div>
          <TableToolbar
            title={
              queryContextActive
                ? "Reminder Queue Siswa"
                : "Reminder Queue Monitor"
            }
            description={
              queryContextActive
                ? "Queue sudah otomatis difilter ke siswa yang dipilih dari halaman detail."
                : "Pantau siapa yang harus ditagih, kenapa masuk queue, dan apa status follow-up-nya."
            }
            searchValue={search}
            onSearchChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            secondaryAction={
              <Button variant="secondary" onClick={() => void loadReminders()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
            }
            primaryAction={
              queryContextActive && focusedPrimaryItem ? (
                <Button
                  onClick={() => void handleManualSend(focusedPrimaryItem.id)}
                  disabled={actionLoadingId === focusedPrimaryItem.id}
                >
                  <Send className="h-4 w-4" />
                  {actionLoadingId === focusedPrimaryItem.id
                    ? "Mengirim..."
                    : "Kirim Reminder"}
                </Button>
              ) : (
                <Button
                  onClick={() => void handleRunQueue()}
                  disabled={isRunning}
                >
                  <Send className="h-4 w-4" />
                  {isRunning ? "Menjalankan..." : "Rebuild + Run Queue"}
                </Button>
              )
            }
          >
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={
                    queryContextActive
                      ? "Cari di reminder siswa ini"
                      : "Cari target, pesan, source, reason, invoice, atau status"
                  }
                  className="pl-10"
                />
              </div>

              <SegmentedTabs
                items={[
                  { value: "all", label: "Semua", count: filteredItems.length },
                  {
                    value: "cash-priority",
                    label: "Cash Priority",
                    count: filteredItems.filter((i) => isCashPriority(i)).length,
                  },
                  {
                    value: "due-now",
                    label: "Due Now",
                    count: filteredItems.filter((i) => isDueNow(i)).length,
                  },
                  {
                    value: "critical",
                    label: "Critical",
                    count: filteredItems.filter((i) => i.priority === "critical")
                      .length,
                  },
                  {
                    value: "high",
                    label: "High",
                    count: filteredItems.filter((i) => i.priority === "high")
                      .length,
                  },
                  {
                    value: "medium-low",
                    label: "Medium / Low",
                    count: filteredItems.filter(
                      (i) => i.priority === "medium" || i.priority === "low",
                    ).length,
                  },
                ]}
                value={tab}
                onChange={(value) => {
                  setTab(value as ReminderTab);
                  setPage(1);
                }}
              />

              <div className="flex flex-wrap gap-2.5">
                <FilterChip
                  label="Semua Status"
                  active={statusFilter === "all"}
                  onClick={() => {
                    setStatusFilter("all");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Queued"
                  active={statusFilter === "queued"}
                  onClick={() => {
                    setStatusFilter("queued");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Processing"
                  active={statusFilter === "processing"}
                  onClick={() => {
                    setStatusFilter("processing");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Sent"
                  active={statusFilter === "sent"}
                  onClick={() => {
                    setStatusFilter("sent");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Failed"
                  active={statusFilter === "failed"}
                  onClick={() => {
                    setStatusFilter("failed");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Cancelled"
                  active={statusFilter === "cancelled"}
                  onClick={() => {
                    setStatusFilter("cancelled");
                    setPage(1);
                  }}
                />
              </div>
            </div>
          </TableToolbar>
        </div>

        <div>
          <AdvancedTable
            columns={columns}
            data={paginatedItems}
            rowKey={(row) => row.id}
            selectable={false}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSort={handleSort}
            emptyTitle={
              queryContextActive
                ? "Reminder siswa ini belum ada"
                : "Reminder queue kosong"
            }
            emptyDescription={
              queryContextActive
                ? "Belum ada item yang cocok dengan siswa yang dipilih."
                : "Jalankan generator queue atau periksa data operasional."
            }
          />
        </div>

        <div>
          <TablePagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={filteredItems.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      </div>
    </DashboardShell>
  );
}

export default function ReminderCenterPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell>
          <Topbar
            title="Reminder Center"
            subtitle="Memuat antrean reminder admin."
          />
          <LoadingState title="Memuat reminder center" />
        </DashboardShell>
      }
    >
      <ReminderCenterPageContent />
    </Suspense>
  );
}

