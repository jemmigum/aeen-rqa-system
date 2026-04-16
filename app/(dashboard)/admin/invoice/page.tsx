"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Receipt,
  TimerReset,
  Wallet,
  Download,
  Plus,
  BellRing,
  RefreshCcw,
  CalendarClock,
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
import { StatusPill } from "@/components/data-table/status-pill";
import { TableToolbar } from "@/components/data-table/table-toolbar";
import { SegmentedTabs } from "@/components/filters/segmented-tabs";
import { FilterChip } from "@/components/filters/filter-chip";
import {
  AdvancedTable,
  type AdvancedTableColumn,
} from "@/components/data-table/advanced-table";
import { RowActions } from "@/components/data-table/row-actions";
import { TablePagination } from "@/components/data-table/table-pagination";
import { FormSection } from "@/components/forms/form-section";
import { SelectField } from "@/components/forms/select-field";
import { RadioGroupField } from "@/components/forms/radio-group-field";
import { CheckboxGroupField } from "@/components/forms/checkbox-group-field";
import { SwitchField } from "@/components/forms/switch-field";
import { UploadDropzone } from "@/components/forms/upload-dropzone";
import { FormStepper } from "@/components/forms/form-stepper";
import { FormMessage } from "@/components/forms/form-message";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import type {
  InvoiceListItem,
  InvoiceStatus,
  InvoiceUrgency,
} from "@/types/invoice";
import { fetchInvoices, recheckInvoicesApi } from "@/lib/api/invoices";
import { runRemindersApi } from "@/lib/api/reminders";
import { generateInvoiceCycleApi } from "@/lib/api/invoice-advanced";

type InvoiceTabValue = "all" | "paid" | "attention" | "critical";
type SortDirection = "asc" | "desc";

const PAGE_SIZE = 5;
const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatCompactCurrency(value: number) {
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} Jt`;
  }

  if (value >= 1_000) {
    return `Rp ${(value / 1_000).toLocaleString("id-ID", {
      maximumFractionDigits: 0,
    })} Rb`;
  }

  return formatCurrency(value);
}

function formatDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(date);
}

function getUrgencyLabel(value: InvoiceUrgency) {
  if (value === "critical") return "Kritis";
  if (value === "high") return "Tinggi";
  if (value === "medium") return "Sedang";
  return "Rendah";
}

function getInvoiceStatusLabel(item: InvoiceListItem) {
  if (item.status === "cancelled") return "Cancelled";
  if (item.outstandingAmount <= 0) return "Paid";
  if (item.status === "overdue") return "Overdue";
  if (item.paidAmount > 0 && item.outstandingAmount > 0) return "Partial";
  if (item.status === "draft") return "Draft";
  return "Upcoming";
}

function getCollectionReason(item: InvoiceListItem) {
  if (item.status === "cancelled") {
    return "Invoice sudah dibatalkan";
  }

  if (item.status === "overdue") {
    return `${item.operationalSnapshot.daysOverdue} hari lewat jatuh tempo`;
  }

  if (item.operationalSnapshot.partiallyPaid) {
    return "Sudah bayar sebagian, perlu follow-up sisa tagihan";
  }

  if (item.operationalSnapshot.unpaid) {
    const days = item.operationalSnapshot.daysUntilDue;
    if (days === null) return "Belum ada due date";
    if (days === 0) return "Jatuh tempo hari ini";
    if (days > 0) return `Jatuh tempo ${days} hari lagi`;
  }

  return "Tagihan aman";
}

function getDueOffsetLabel(item: InvoiceListItem) {
  const days = item.operationalSnapshot.daysUntilDue;
  if (days === null) return "Tanggal belum ada";
  if (days >= 0) return `H-${days}`;
  return `${Math.abs(days)} hari lewat`;
}

function getSortValueForStatus(item: InvoiceListItem) {
  const label = getInvoiceStatusLabel(item);
  if (label === "Paid") return 5;
  if (label === "Partial") return 4;
  if (label === "Upcoming") return 3;
  if (label === "Draft") return 2;
  if (label === "Overdue") return 1;
  return 0;
}

function getSortValueForUrgency(item: InvoiceListItem) {
  const urgency = item.operationalSnapshot.urgency;
  if (urgency === "critical") return 4;
  if (urgency === "high") return 3;
  if (urgency === "medium") return 2;
  return 1;
}

function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "date" | "number";
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 w-full rounded-[16px] border border-[var(--border)] bg-white px-3 text-sm outline-none transition focus:border-[var(--brand-primary-strong)]"
      />
    </label>
  );
}

function LabeledTextarea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full rounded-[16px] border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none transition focus:border-[var(--brand-primary-strong)]"
      />
    </label>
  );
}

export default function InvoicePage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<InvoiceTabValue>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | InvoiceStatus | "paid" | "partial" | "critical" | "high"
  >("all");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    "id" | "studentName" | "amountNumber" | "dueDate" | "status" | "urgency"
  >("urgency");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const [invoiceStatus, setInvoiceStatus] = useState("issued");
  const [billingRule, setBillingRule] = useState("start-date");
  const [channels, setChannels] = useState<string[]>(["wa", "dashboard"]);
  const [autoReminder, setAutoReminder] = useState(true);

  const [cycleLabel, setCycleLabel] = useState("SPP Bulanan");
  const [cycleAmount, setCycleAmount] = useState("650000");
  const [cycleDueDate, setCycleDueDate] = useState("");
  const [cycleIssueDate, setCycleIssueDate] = useState("");
  const [cycleNote, setCycleNote] = useState("");

  const [items, setItems] = useState<InvoiceListItem[]>([]);
  const [source, setSource] = useState("firestore");
  const [isLoading, setIsLoading] = useState(true);
  const [isRechecking, setIsRechecking] = useState(false);
  const [isRunningReminder, setIsRunningReminder] = useState(false);
  const [isGeneratingCycle, setIsGeneratingCycle] = useState(false);
  const [error, setError] = useState("");

  const loadInvoices = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetchInvoices({
        tenantId: DEFAULT_TENANT_ID,
        limit: 100,
      });

      setItems(response.items);
      setSource("firestore");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data invoice");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRecheck = useCallback(async () => {
    try {
      setIsRechecking(true);
      setError("");
      await recheckInvoicesApi({ tenantId: DEFAULT_TENANT_ID, limit: 100 });
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal recheck invoice");
    } finally {
      setIsRechecking(false);
    }
  }, [loadInvoices]);

  const handleRunReminder = useCallback(async () => {
    try {
      setIsRunningReminder(true);
      setError("");
      await runRemindersApi();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menjalankan reminder");
    } finally {
      setIsRunningReminder(false);
    }
  }, []);

  const handleGenerateCycle = useCallback(async () => {
    try {
      setIsGeneratingCycle(true);
      setError("");

      await generateInvoiceCycleApi({
        tenantId: DEFAULT_TENANT_ID,
        cycleLabel,
        issueDate: cycleIssueDate || null,
        dueDate: cycleDueDate || null,
        amount: Number(cycleAmount || 0),
        note: cycleNote || null,
        saveMode: invoiceStatus === "draft" ? "draft" : "issued",
      });

      await loadInvoices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal generate billing cycle",
      );
    } finally {
      setIsGeneratingCycle(false);
    }
  }, [
    cycleAmount,
    cycleDueDate,
    cycleIssueDate,
    cycleLabel,
    cycleNote,
    invoiceStatus,
    loadInvoices,
  ]);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const filteredInvoices = useMemo(() => {
    let result = [...items];

    if (search.trim()) {
      const keyword = search.toLowerCase();
      result = result.filter((item) =>
        [
          item.id,
          item.invoiceNumber,
          item.studentName,
          item.guardianName,
          item.className,
          item.note,
          item.totalAmount,
          item.dueDate,
          getUrgencyLabel(item.operationalSnapshot.urgency),
          item.operationalSnapshot.collectionPriority,
          getCollectionReason(item),
          getInvoiceStatusLabel(item),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword),
      );
    }

    if (tab === "paid") {
      result = result.filter((item) => item.outstandingAmount <= 0);
    }

    if (tab === "attention") {
      result = result.filter(
        (item) =>
          item.status === "overdue" ||
          item.operationalSnapshot.urgency === "high" ||
          item.operationalSnapshot.urgency === "critical" ||
          item.operationalSnapshot.unpaid,
      );
    }

    if (tab === "critical") {
      result = result.filter(
        (item) => item.operationalSnapshot.urgency === "critical",
      );
    }

    if (statusFilter === "critical" || statusFilter === "high") {
      result = result.filter(
        (item) => item.operationalSnapshot.urgency === statusFilter,
      );
    } else if (statusFilter === "paid") {
      result = result.filter((item) => item.outstandingAmount <= 0);
    } else if (statusFilter === "partial") {
      result = result.filter(
        (item) => item.paidAmount > 0 && item.outstandingAmount > 0,
      );
    } else if (statusFilter !== "all") {
      result = result.filter((item) => item.status === statusFilter);
    }

    result.sort((a, b) => {
      let compare = 0;

      switch (sortKey) {
        case "amountNumber":
          compare = a.totalAmount - b.totalAmount;
          break;
        case "urgency":
          compare = getSortValueForUrgency(a) - getSortValueForUrgency(b);
          break;
        case "studentName":
          compare = String(a.studentName || "").localeCompare(
            String(b.studentName || ""),
            "id",
            { sensitivity: "base" },
          );
          break;
        case "dueDate":
          compare = String(a.dueDate || "").localeCompare(
            String(b.dueDate || ""),
            "id",
          );
          break;
        case "status":
          compare = getSortValueForStatus(a) - getSortValueForStatus(b);
          break;
        default:
          compare = String(a.invoiceNumber || a.id).localeCompare(
            String(b.invoiceNumber || b.id),
            "id",
            { sensitivity: "base" },
          );
      }

      return sortDirection === "asc" ? compare : -compare;
    });

    return result;
  }, [items, search, tab, statusFilter, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE));

  const paginatedInvoices = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredInvoices.slice(start, start + PAGE_SIZE);
  }, [filteredInvoices, page]);

  const handleSort = (key: string) => {
    const nextKey = key as typeof sortKey;

    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }

    setSortKey(nextKey);
    setSortDirection(
      nextKey === "urgency" || nextKey === "amountNumber" ? "desc" : "asc",
    );
  };

  const totalAmount = filteredInvoices.reduce(
    (acc, item) => acc + item.totalAmount,
    0,
  );
  const paidCount = filteredInvoices.filter(
    (item) => item.outstandingAmount <= 0,
  ).length;
  const upcomingCount = filteredInvoices.filter(
    (item) => item.status === "issued" || item.status === "draft",
  ).length;
  const overdueCount = filteredInvoices.filter(
    (item) => item.status === "overdue",
  ).length;

  const columns: AdvancedTableColumn<InvoiceListItem>[] = [
    {
      key: "id",
      label: "Invoice",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">{item.invoiceNumber}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {item.className || "-"}
          </p>
        </div>
      ),
    },
    {
      key: "studentName",
      label: "Siswa",
      sortable: true,
      render: (item) => (
        <div>
          <p>{item.studentName || "-"}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {item.guardianName || "Tanpa wali"}
          </p>
        </div>
      ),
    },
    {
      key: "amountNumber",
      label: "Nominal",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">{formatCurrency(item.totalAmount)}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            Prioritas: {item.operationalSnapshot.collectionPriority}
          </p>
        </div>
      ),
    },
    {
      key: "dueDate",
      label: "Jatuh Tempo",
      sortable: true,
      render: (item) => (
        <div>
          <p>{formatDate(item.dueDate)}</p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {getDueOffsetLabel(item)}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (item) => <StatusPill value={getInvoiceStatusLabel(item)} />,
    },
    {
      key: "urgency",
      label: "Urgency",
      sortable: true,
      render: (item) => (
        <div>
          <p className="font-medium">
            {getUrgencyLabel(item.operationalSnapshot.urgency)}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {getCollectionReason(item)}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      label: "Aksi",
      className: "w-[220px]",
      render: (item) => (
        <RowActions
          actions={[
            { label: "Lihat Detail", href: `/admin/invoice/${item.id}` },
            { label: "Edit Invoice", href: `/admin/invoice/${item.id}/edit` },
            { label: "Kirim Reminder" },
            { label: "Tandai Lunas" },
            { label: "Cancel Invoice", tone: "danger" },
          ]}
        />
      ),
    },
  ];

  const tabCounts = {
    all: items.length,
    paid: items.filter((item) => item.outstandingAmount <= 0).length,
    attention: items.filter(
      (item) =>
        item.status === "overdue" ||
        item.operationalSnapshot.urgency === "high" ||
        item.operationalSnapshot.urgency === "critical" ||
        item.operationalSnapshot.unpaid,
    ).length,
    critical: items.filter(
      (item) => item.operationalSnapshot.urgency === "critical",
    ).length,
  };

  return (
    <DashboardShell>
      <Topbar
        title="SPP / Invoice"
        subtitle={`Billing awareness dashboard dari data layer aktif. Source: ${source}.`}
      />

      {isLoading ? (
        <LoadingState title="Memuat invoice dan urgency billing" />
      ) : error ? (
        <ErrorState
          title="Gagal memuat data invoice"
          description={error}
          onAction={() => void loadInvoices()}
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Total Tagihan"
              value={formatCompactCurrency(totalAmount)}
              helper="Akumulasi data yang sedang dibaca"
              icon={<Wallet className="h-5 w-5" />}
            />
            <KpiCard
              title="Paid"
              value={`${paidCount}`}
              helper="Tagihan sudah aman"
              icon={<Receipt className="h-5 w-5" />}
              tone="success"
            />
            <KpiCard
              title="Upcoming"
              value={`${upcomingCount}`}
              helper="Perlu reminder terjadwal"
              icon={<TimerReset className="h-5 w-5" />}
              tone="warning"
            />
            <KpiCard
              title="Overdue"
              value={`${overdueCount}`}
              helper="Perlu follow-up manual"
              icon={<CreditCard className="h-5 w-5" />}
              tone="danger"
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Billing Lens"
                title="Cara membaca invoice secara operasional"
                description="Invoice perlu dibaca dari timing, urgensi, prioritas penagihan, partial payment, dan status cancel."
              />
              <PremiumCardBody className="grid gap-4 md:grid-cols-3">
                <div className="rounded-[22px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Paid</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">
                    Tagihan aman dan tinggal masuk arsip monitoring.
                  </p>
                </div>
                <div className="rounded-[22px] bg-amber-50 p-4">
                  <p className="font-medium text-amber-700">Due Soon / Partial</p>
                  <p className="mt-2 text-sm leading-6 text-amber-700/90">
                    Belum overdue, atau sudah bayar sebagian, tapi masih perlu
                    follow-up.
                  </p>
                </div>
                <div className="rounded-[22px] bg-red-50 p-4">
                  <p className="font-medium text-red-700">Overdue / Critical</p>
                  <p className="mt-2 text-sm leading-6 text-red-700/90">
                    Perlu tindakan cepat karena berpengaruh ke cashflow dan
                    stabilitas kelas.
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Quick Actions"
                title="Aksi cepat billing"
                description="Gunakan untuk ritme penagihan harian admin."
              />
              <PremiumCardBody className="flex flex-wrap gap-2.5">
                <Button variant="secondary" onClick={() => void loadInvoices()}>
                  <RefreshCcw className="h-4 w-4" />
                  Refresh
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void handleRecheck()}
                  disabled={isRechecking}
                >
                  <RefreshCcw className="h-4 w-4" />
                  {isRechecking ? "Rechecking..." : "Recheck Status"}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void handleRunReminder()}
                  disabled={isRunningReminder}
                >
                  <BellRing className="h-4 w-4" />
                  {isRunningReminder ? "Menjalankan..." : "Jalankan Reminder"}
                </Button>
                <Link href="/admin/invoice/new">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Buat Invoice
                  </Button>
                </Link>
              </PremiumCardBody>
            </PremiumCard>
          </div>

          <div className="mt-5">
            <TableToolbar
              title="Invoice Collection Dashboard"
              description="Gunakan tabs, chips, sorting, urgency, dan billing cycle untuk mengelola tagihan siswa dengan cepat."
              searchValue={search}
              onSearchChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              searchPlaceholder="Cari invoice, siswa, kelas..."
              primaryAction={
                <Link href="/admin/invoice/new">
                  <Button className="whitespace-nowrap">
                    <Plus className="h-4 w-4" />
                    Buat Invoice
                  </Button>
                </Link>
              }
              secondaryAction={
                <Button variant="secondary" className="whitespace-nowrap">
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              }
            >
              <SegmentedTabs
                items={[
                  { value: "all", label: "Semua", count: tabCounts.all },
                  { value: "paid", label: "Paid", count: tabCounts.paid },
                  {
                    value: "attention",
                    label: "Perlu Perhatian",
                    count: tabCounts.attention,
                  },
                  {
                    value: "critical",
                    label: "Kritis",
                    count: tabCounts.critical,
                  },
                ]}
                value={tab}
                onChange={(value) => {
                  setTab(value as InvoiceTabValue);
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
                  label="Paid"
                  active={statusFilter === "paid"}
                  onClick={() => {
                    setStatusFilter("paid");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Issued"
                  active={statusFilter === "issued"}
                  onClick={() => {
                    setStatusFilter("issued");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Overdue"
                  active={statusFilter === "overdue"}
                  onClick={() => {
                    setStatusFilter("overdue");
                    setPage(1);
                  }}
                />
                <FilterChip
                  label="Urgency Kritis"
                  active={statusFilter === "critical"}
                  onClick={() => {
                    setStatusFilter("critical");
                    setPage(1);
                  }}
                />
              </div>
            </TableToolbar>
          </div>

          <div className="mt-5">
            <AdvancedTable
              columns={columns}
              data={paginatedInvoices}
              rowKey={(row) => row.id}
              selectable={false}
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSort={handleSort}
              emptyTitle="Tidak ada invoice yang cocok"
              emptyDescription="Coba ubah pencarian atau filter status."
            />
          </div>

          <div className="mt-5">
            <TablePagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={filteredInvoices.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1fr]">
            <PremiumCard>
              <PremiumCardHeader
                eyebrow="Collection Notes"
                title="Prinsip follow-up tagihan"
                description="Admin perlu tahu kapan cukup reminder, kapan harus follow-up manual, kapan partial payment cukup, dan kapan invoice perlu dibatalkan."
              />
              <PremiumCardBody className="space-y-3">
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Upcoming</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Cocok untuk reminder otomatis H-7, H-3, dan H-1.
                  </p>
                </div>
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Partial Payment</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Sudah ada niat bayar, tapi admin harus follow-up sisa
                    tagihan sampai lunas.
                  </p>
                </div>
                <div className="rounded-[18px] bg-[var(--muted)] p-4">
                  <p className="font-medium">Overdue kritis</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    Sudah memengaruhi stabilitas operasional dan harus
                    diprioritaskan hari itu juga.
                  </p>
                </div>
              </PremiumCardBody>
            </PremiumCard>

            <FormSection
              title="Generate Billing Cycle"
              description="Bikin invoice massal berdasarkan siklus tagihan tanpa upload file dulu."
            >
              <FormStepper
                items={[
                  {
                    title: "Cycle",
                    description: "Nama cycle & mode simpan.",
                    isDone: true,
                  },
                  {
                    title: "Tanggal",
                    description: "Issue & due date.",
                    isActive: true,
                  },
                  {
                    title: "Finalisasi",
                    description: "Nominal & catatan.",
                  },
                ]}
              />

              <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1fr]">
                <div className="space-y-4">
                  <LabeledInput
                    label="Nama billing cycle"
                    value={cycleLabel}
                    onChange={setCycleLabel}
                    placeholder="SPP Bulanan Mei 2026"
                  />

                  <LabeledInput
                    label="Nominal standar"
                    type="number"
                    value={cycleAmount}
                    onChange={setCycleAmount}
                    placeholder="650000"
                  />

                  <LabeledInput
                    label="Tanggal terbit"
                    type="date"
                    value={cycleIssueDate}
                    onChange={setCycleIssueDate}
                  />

                  <LabeledInput
                    label="Jatuh tempo"
                    type="date"
                    value={cycleDueDate}
                    onChange={setCycleDueDate}
                  />
                </div>

                <div className="space-y-4">
                  <SelectField
                    label="Status invoice hasil generate"
                    value={invoiceStatus}
                    onChange={setInvoiceStatus}
                    options={[
                      { label: "Issued", value: "issued" },
                      { label: "Draft", value: "draft" },
                    ]}
                  />

                  <RadioGroupField
                    label="Aturan billing"
                    value={billingRule}
                    onChange={setBillingRule}
                    options={[
                      {
                        label: "Tanggal mulai belajar",
                        value: "start-date",
                        description:
                          "Due date mengikuti anchor tanggal masuk siswa.",
                      },
                      {
                        label: "Tanggal tetap bulanan",
                        value: "fixed-monthly",
                        description:
                          "Semua siswa ditagih di tanggal yang sama setiap bulan.",
                      },
                    ]}
                  />

                  <CheckboxGroupField
                    label="Kanal reminder"
                    values={channels}
                    onChange={setChannels}
                    options={[
                      {
                        label: "WhatsApp personal",
                        value: "wa",
                        description: "Pengingat langsung ke nomor utama.",
                      },
                      {
                        label: "Dashboard notification",
                        value: "dashboard",
                        description: "Muncul di portal siswa / orang tua.",
                      },
                      {
                        label: "Email backup",
                        value: "email",
                        description: "Arsip dan backup komunikasi tagihan.",
                      },
                    ]}
                  />

                  <SwitchField
                    label="Aktifkan auto reminder"
                    description="Jika aktif, sistem akan memasukkan tagihan ke queue reminder."
                    checked={autoReminder}
                    onChange={setAutoReminder}
                  />
                </div>
              </div>

              <div className="mt-5">
                <UploadDropzone
                  label="Lampiran batch"
                  description="Sementara opsional. Nanti bisa dipakai untuk file invoice pendukung."
                />
              </div>

              <div className="mt-5">
                <LabeledTextarea
                  label="Catatan cycle"
                  value={cycleNote}
                  onChange={setCycleNote}
                  placeholder="Catatan billing cycle bulanan, promo, atau kebijakan pengecualian."
                />
              </div>

              <div className="mt-5">
                <FormMessage
                  type="info"
                  message="Cycle generator ini cocok untuk membuat invoice massal bulanan sebelum masuk ke automation engine penuh."
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <Button
                  onClick={() => void handleGenerateCycle()}
                  disabled={isGeneratingCycle}
                >
                  <CalendarClock className="h-4 w-4" />
                  {isGeneratingCycle ? "Generating..." : "Generate Cycle"}
                </Button>

                <Link href="/admin/invoice/new">
                  <Button variant="secondary">
                    <Plus className="h-4 w-4" />
                    Buat Invoice Manual
                  </Button>
                </Link>

                <Button
                  variant="secondary"
                  onClick={() => void handleRunReminder()}
                >
                  <BellRing className="h-4 w-4" />
                  Kirim Reminder
                </Button>
              </div>
            </FormSection>
          </div>
        </>
      )}
    </DashboardShell>
  );
}