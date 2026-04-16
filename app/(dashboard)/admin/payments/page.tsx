"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Loader2,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Topbar } from "@/components/layout/topbar";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoadingState } from "@/components/states/loading-state";
import { ErrorState } from "@/components/states/error-state";
import { StatusPill } from "@/components/data-table/status-pill";
import type { StudentOperationalSnapshot } from "@/types/student";
import { getStudentsApi } from "@/lib/api/students";

type ProgramCode = "RQA" | "LITE" | "TNO" | "OSHA";
type BillingPeriod = "monthly" | "quarterly" | "semester" | "yearly";
type PaymentStatus = "pending_review" | "paid" | "rejected";
type PaymentStudentMode = "card" | "manual";
type BillingGroup = "all" | "unpaid" | "active" | "expiring" | "expired";
type PaymentDeskView = "all" | "paid" | "pending" | "followup";

type PaymentItem = {
  id: string;
  studentId: string;
  fullName: string;
  program: string;
  billingPeriod: string;
  amount: number;
  paymentDate: string;
  periodStart: string;
  periodEnd: string;
  bonusDays: number;
  accessEndAt: string;
  bank: string;
  paymentMethod: string;
  proofUrl: string;
  note: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

type PaymentResponse = {
  ok?: boolean;
  items?: PaymentItem[];
  summary?: {
    total: number;
    totalPaid: number;
    totalPendingReview: number;
    totalRejected: number;
  };
  message?: string;
};

type MemberItem = {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  className: string;
  program: ProgramCode | "UNKNOWN";
  memberStatus: string;
  accessTier: string;
  billingPeriod: BillingPeriod | "unknown";
  billingStatus: string;
  nextDueDate: string;
  initialPaymentStatus: string;
};

type MembersResponse = {
  ok?: boolean;
  items?: MemberItem[];
  message?: string;
};

type PaymentStudentRow = MemberItem & {
  source: "member" | "student_only";
};

type ImportRowStatus = "valid" | "review" | "failed";

type ImportPreviewRow = {
  rowNumber: number;
  status: ImportRowStatus;
  studentId: string;
  excelName: string;
  systemName: string;
  excelProgram: string;
  systemProgram: string;
  billingPeriod: BillingPeriod | "";
  paymentStatus: PaymentStatus | "";
  paymentDate: string;
  periodStart: string;
  periodEnd: string;
  bonusDays: number;
  accessEndAt: string;
  amount: number;
  bank: string;
  paymentMethod: string;
  note: string;
  messages: string[];
};

type ImportPreviewResponse = {
  ok?: boolean;
  fileName?: string;
  sheetName?: string;
  summary?: {
    totalRows: number;
    validRows: number;
    reviewRows: number;
    failedRows: number;
    matchedStudents: number;
    missingStudentId: number;
    invalidDates: number;
    invalidRequired: number;
    invalidAmount: number;
  };
  rows?: ImportPreviewRow[];
  message?: string;
};

type ImportCommitResponse = {
  ok?: boolean;
  importBatchId?: string;
  summary?: {
    totalRows: number;
    importedRows: number;
    skippedRows: number;
    failedRows: number;
    touchedStudents: number;
  };
  imported?: Array<{
    rowNumber: number;
    studentId: string;
    paymentId: string;
  }>;
  skipped?: Array<{
    rowNumber: number;
    studentId: string;
    status: string;
    messages: string[];
  }>;
  failed?: Array<{
    rowNumber: number;
    studentId: string;
    message: string;
  }>;
  message?: string;
};

const PROGRAM_PRICING: Record<
  ProgramCode,
  Partial<Record<BillingPeriod, number>>
> = {
  RQA: {
    monthly: 300000,
    quarterly: 750000,
    semester: 1500000,
    yearly: 2400000,
  },
  LITE: {
    monthly: 150000,
    quarterly: 400000,
    semester: 750000,
    yearly: 1500000,
  },
  TNO: {
    monthly: 135000,
    semester: 730000,
    yearly: 1366000,
  },
  OSHA: {
    monthly: 89000,
    quarterly: 240000,
    semester: 440000,
    yearly: 780000,
  },
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function toDateInputValue(value: Date) {
  return value.toISOString().slice(0, 10);
}

function formatDateLabel(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function calculatePeriodEnd(periodStart: string, billingPeriod: BillingPeriod) {
  const base = new Date(periodStart);
  const y = base.getFullYear();
  const m = base.getMonth();
  const d = base.getDate();

  if (Number.isNaN(base.getTime())) {
    return "";
  }

  if (billingPeriod === "monthly") {
    return toDateInputValue(new Date(y, m + 1, d - 1));
  }

  if (billingPeriod === "quarterly") {
    return toDateInputValue(new Date(y, m + 3, d - 1));
  }

  if (billingPeriod === "semester") {
    return toDateInputValue(new Date(y, m + 6, d - 1));
  }

  return toDateInputValue(new Date(y + 1, m, d - 1));
}

function addBonusDays(dateValue: string, bonusDays: number) {
  const base = new Date(dateValue);
  if (Number.isNaN(base.getTime())) {
    return "";
  }
  base.setDate(base.getDate() + Number(bonusDays || 0));
  return toDateInputValue(base);
}

function normalizePhone(phone: string) {
  if (!phone) return "";
  let cleaned = phone.replace(/\D/g, "");

  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  }

  if (!cleaned.startsWith("62")) {
    cleaned = "62" + cleaned;
  }

  return cleaned;
}

function normalizeKey(value: string) {
  return String(value || "").trim().toLowerCase();
}

function parseSafeDate(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function diffDaysFromToday(targetDate: string) {
  const date = parseSafeDate(targetDate);
  if (!date) return null;

  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const diffMs = startOfTarget.getTime() - startOfToday.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function deriveBillingGroup(member: MemberItem): BillingGroup {
  const billingStatus = (member.billingStatus || "").trim().toLowerCase();
  const days = diffDaysFromToday(member.nextDueDate);

  if (!member.nextDueDate) {
    return "unpaid";
  }

  if (
    billingStatus.includes("unpaid") ||
    billingStatus.includes("belum") ||
    billingStatus.includes("pending")
  ) {
    return "unpaid";
  }

  if (days !== null && days < 0) {
    return "expired";
  }

  if (days !== null && days <= 7) {
    return "expiring";
  }

  if (
    billingStatus.includes("paid") ||
    billingStatus.includes("active") ||
    billingStatus.includes("lunas")
  ) {
    return "active";
  }

  if (days !== null && days > 7) {
    return "active";
  }

  return "unpaid";
}

function getBillingBadgeClass(group: BillingGroup) {
  if (group === "active") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (group === "expiring") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  if (group === "expired") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

function getBillingLabel(group: BillingGroup) {
  if (group === "active") return "Aktif";
  if (group === "expiring") return "Hampir Habis";
  if (group === "expired") return "Expired";
  if (group === "unpaid") return "Belum Bayar";
  return "Semua";
}

function getImportStatusBadgeClass(status: ImportRowStatus) {
  if (status === "valid") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (status === "review") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-rose-200 bg-rose-50 text-rose-700";
}

function getImportStatusLabel(status: ImportRowStatus) {
  if (status === "valid") return "Valid";
  if (status === "review") return "Review";
  return "Gagal";
}

function mapStudentToPaymentRow(
  item: StudentOperationalSnapshot,
): PaymentStudentRow {
  const record = item.record;

  return {
    id: String(record.id || ""),
    studentId: String(record.id || ""),
    fullName: String(record.fullName || ""),
    email: String(record.email || ""),
    phone: String(record.phone || ""),
    city: String(record.city || ""),
    className: String(record.className || ""),
    program:
      record.program === "RQA" ||
      record.program === "LITE" ||
      record.program === "TNO" ||
      record.program === "OSHA"
        ? record.program
        : "UNKNOWN",
    memberStatus: "student_only",
    accessTier: "-",
    billingPeriod: "unknown",
    billingStatus: "belum_setup_member",
    nextDueDate: String(record.billing?.nextDueDate || ""),
    initialPaymentStatus: "",
    source: "student_only",
  };
}

function mergeStudentsWithMembers(
  students: StudentOperationalSnapshot[],
  members: MemberItem[],
): PaymentStudentRow[] {
  const memberMap = new Map(
    members.map((item) => [String(item.studentId || "").trim(), item]),
  );

  const mergedFromStudents: PaymentStudentRow[] = students.map((student) => {
    const studentId = String(student.record.id || "").trim();
    const matchedMember = memberMap.get(studentId);

    if (matchedMember) {
      return {
        ...matchedMember,
        email: matchedMember.email || String(student.record.email || ""),
        phone: matchedMember.phone || String(student.record.phone || ""),
        city: matchedMember.city || String(student.record.city || ""),
        className: matchedMember.className || String(student.record.className || ""),
        fullName: matchedMember.fullName || String(student.record.fullName || ""),
        program:
          matchedMember.program && matchedMember.program !== "UNKNOWN"
            ? matchedMember.program
            : (mapStudentToPaymentRow(student).program as ProgramCode | "UNKNOWN"),
        source: "member",
      };
    }

    return mapStudentToPaymentRow(student);
  });

  const studentIds = new Set(
    students.map((student) => String(student.record.id || "").trim()),
  );

  const memberOnlyRows: PaymentStudentRow[] = members
    .filter((member) => !studentIds.has(String(member.studentId || "").trim()))
    .map((member) => ({
      ...member,
      source: "member",
    }));

  return [...mergedFromStudents, ...memberOnlyRows];
}

function buildWhatsAppLink(student: MemberItem, billingGroup: BillingGroup) {
  const phone = normalizePhone(student.phone || "");

  if (!phone) return "";

  const statusLabel =
    billingGroup === "expired"
      ? "Sudah Jatuh Tempo"
      : billingGroup === "expiring"
        ? "Hampir Habis"
        : student.billingStatus || "Belum Bayar";

  const message = `
Assalamu’alaikum Ayah/Bunda,

Kami informasikan bahwa status pembayaran program ${
    student.program
  } atas nama *${student.fullName}* saat ini perlu ditindaklanjuti.

Status Billing: ${statusLabel}
Program: ${student.program}
Periode Bayar: ${student.billingPeriod === "unknown" ? "-" : student.billingPeriod}
Next Due: ${student.nextDueDate || "-"}

Silakan konfirmasi pembayaran melalui WA ini.

Barakallahu fiikum.
Admin Rumah Quran AEEN
`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message.trim())}`;
}

function isValidProgramCode(value: string): value is ProgramCode {
  return value === "RQA" || value === "LITE" || value === "TNO" || value === "OSHA";
}

function matchStudentContext(
  item: Pick<MemberItem, "studentId" | "fullName" | "program">,
  params: {
    studentId?: string;
    fullName?: string;
    program?: string;
  },
) {
  const byStudentId =
    !!params.studentId &&
    normalizeKey(item.studentId) === normalizeKey(params.studentId);

  const byFullName =
    !!params.fullName &&
    normalizeKey(item.fullName) === normalizeKey(params.fullName);

  const byProgram =
    !!params.program &&
    normalizeKey(item.program) === normalizeKey(params.program);

  return byStudentId || byFullName || (byProgram && (byStudentId || byFullName));
}

function matchPaymentContext(
  item: Pick<PaymentItem, "studentId" | "fullName" | "program">,
  params: {
    studentId?: string;
    fullName?: string;
    program?: string;
  },
) {
  const byStudentId =
    !!params.studentId &&
    normalizeKey(item.studentId) === normalizeKey(params.studentId);

  const byFullName =
    !!params.fullName &&
    normalizeKey(item.fullName) === normalizeKey(params.fullName);

  const byProgram =
    !!params.program &&
    normalizeKey(item.program) === normalizeKey(params.program);

  return byStudentId || byFullName || (byProgram && (byStudentId || byFullName));
}

function normalizeDeskView(value: string | null): PaymentDeskView {
  if (
    value === "all" ||
    value === "paid" ||
    value === "pending" ||
    value === "followup"
  ) {
    return value;
  }

  return "all";
}

function AdminPaymentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const importFileInputRef = useRef<HTMLInputElement | null>(null);

  const studentIdFromQuery = searchParams.get("studentId") || "";
  const fullNameFromQuery = searchParams.get("fullName") || "";
  const programFromQuery = searchParams.get("program") || "";
  const viewFromQuery = normalizeDeskView(searchParams.get("view"));

  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [members, setMembers] = useState<PaymentStudentRow[]>([]);
  const [summary, setSummary] = useState<PaymentResponse["summary"] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<MemberItem | null>(null);
  const [studentMode, setStudentMode] = useState<PaymentStudentMode>("card");
  const [billingGroupFilter, setBillingGroupFilter] =
    useState<BillingGroup>("all");
  const [manualStudentId, setManualStudentId] = useState("");
  const [manualStudentName, setManualStudentName] = useState("");
  const [search, setSearch] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [didAutoOpenFromQuery, setDidAutoOpenFromQuery] = useState(false);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importStep, setImportStep] = useState<1 | 2 | 3 | 4>(1);
  const [isImporting, setIsImporting] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [importPreview, setImportPreview] = useState<ImportPreviewResponse | null>(null);
  const [importRows, setImportRows] = useState<ImportPreviewRow[]>([]);
  const [importFilter, setImportFilter] = useState<"all" | ImportRowStatus>("all");
  const [importSearch, setImportSearch] = useState("");
  const [importReviewRows, setImportReviewRows] = useState(true);
  const [rebuildBillingSnapshots, setRebuildBillingSnapshots] = useState(true);
  const [importResult, setImportResult] = useState<ImportCommitResponse | null>(null);

  const today = useMemo(() => toDateInputValue(new Date()), []);

  const [program, setProgram] = useState<ProgramCode>("OSHA");
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("monthly");
  const [paymentDate, setPaymentDate] = useState(today);
  const [periodStart, setPeriodStart] = useState(today);
  const [bank, setBank] = useState("BCA");
  const [paymentMethod, setPaymentMethod] = useState("transfer");
  const [proofUrl, setProofUrl] = useState("");
  const [note, setNote] = useState("");
  const [bonusDays, setBonusDays] = useState(0);
  const [manualAmount, setManualAmount] = useState("");
  const [status, setStatus] = useState<PaymentStatus>("paid");

  const queryContextActive = Boolean(studentIdFromQuery || fullNameFromQuery);

  const autoAmount = useMemo(() => {
    return PROGRAM_PRICING[program][billingPeriod] ?? 0;
  }, [program, billingPeriod]);

  const finalAmount = useMemo(() => {
    const manual = Number(manualAmount || 0);
    return manual > 0 ? manual : autoAmount;
  }, [manualAmount, autoAmount]);

  const periodEnd = useMemo(() => {
    return calculatePeriodEnd(periodStart, billingPeriod);
  }, [periodStart, billingPeriod]);

  const accessEndAt = useMemo(() => {
    return addBonusDays(periodEnd, bonusDays);
  }, [periodEnd, bonusDays]);

  function updateDeskView(nextView: PaymentDeskView) {
    const params = new URLSearchParams(searchParams.toString());

    if (nextView === "all") {
      params.delete("view");
    } else {
      params.set("view", nextView);
    }

    router.push(`/admin/payments${params.toString() ? `?${params.toString()}` : ""}`);
  }

  async function loadAll() {
    try {
      setIsLoading(true);
      setError("");

      const [paymentsResponse, membersResponse, studentsResponse] =
        await Promise.all([
          fetch("/api/payments?limit=200", { cache: "no-store" }),
          fetch("/api/admin/members", { cache: "no-store" }),
          getStudentsApi({
            page: 1,
            pageSize: 5000,
            search: "",
            risk: "all",
            billing: "all",
            sortKey: "fullName",
            sortDirection: "asc",
          }),
        ]);

      const paymentsJson = (await paymentsResponse.json()) as PaymentResponse;
      const membersJson = (await membersResponse.json()) as MembersResponse;

      if (!paymentsResponse.ok || !paymentsJson.ok) {
        throw new Error(paymentsJson.message || "Gagal memuat payments");
      }

      if (!membersResponse.ok || !membersJson.ok) {
        throw new Error(membersJson.message || "Gagal memuat members");
      }

      const studentItems = Array.isArray(studentsResponse.operational)
        ? studentsResponse.operational
        : [];

      const memberItems = (membersJson.items ?? []).filter(
        (item) => String(item.studentId || "").trim().length > 0,
      );

      const mergedStudents = mergeStudentsWithMembers(studentItems, memberItems);

      setPayments(paymentsJson.items ?? []);
      setSummary(paymentsJson.summary ?? null);
      setMembers(mergedStudents);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data payments",
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    if (!queryContextActive) return;

    const keyword = fullNameFromQuery || studentIdFromQuery;
    setSearch(keyword);
    setPaymentSearch(keyword);
    setBillingGroupFilter("all");
  }, [queryContextActive, studentIdFromQuery, fullNameFromQuery]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (showImportModal) {
          closeImportModal();
          return;
        }
        closePaymentModal();
      }
    }

    if (showModal || showImportModal) {
      window.addEventListener("keydown", onKeyDown);
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showModal, showImportModal]);

  useEffect(() => {
    if (!queryContextActive) return;
    if (didAutoOpenFromQuery) return;
    if (!members.length) return;

    const matchedStudent =
      members.find((item) =>
        matchStudentContext(item, {
          studentId: studentIdFromQuery,
          fullName: fullNameFromQuery,
          program: programFromQuery,
        }),
      ) ||
      members.find(
        (item) => normalizeKey(item.studentId) === normalizeKey(studentIdFromQuery),
      ) ||
      members.find(
        (item) => normalizeKey(item.fullName) === normalizeKey(fullNameFromQuery),
      );

    if (matchedStudent) {
      setStudentMode("card");
      setSelectedStudent(matchedStudent);
      setManualStudentId("");
      setManualStudentName("");
      resetForm(matchedStudent);
      setShowModal(true);
      setDidAutoOpenFromQuery(true);
      return;
    }

    setStudentMode("manual");
    setSelectedStudent(null);
    resetForm(null, {
      studentId: studentIdFromQuery,
      fullName: fullNameFromQuery,
      program: isValidProgramCode(programFromQuery) ? programFromQuery : undefined,
    });
    setShowModal(true);
    setDidAutoOpenFromQuery(true);
  }, [
    queryContextActive,
    studentIdFromQuery,
    fullNameFromQuery,
    programFromQuery,
    members,
    didAutoOpenFromQuery,
  ]);

  const memberSummary = useMemo(() => {
    const all = members.length;
    const unpaid = members.filter(
      (member) => deriveBillingGroup(member) === "unpaid",
    ).length;
    const active = members.filter(
      (member) => deriveBillingGroup(member) === "active",
    ).length;
    const expiring = members.filter(
      (member) => deriveBillingGroup(member) === "expiring",
    ).length;
    const expired = members.filter(
      (member) => deriveBillingGroup(member) === "expired",
    ).length;

    return {
      all,
      unpaid,
      active,
      expiring,
      expired,
      followup: unpaid + expiring + expired,
    };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return members.filter((item) => {
      const billingGroup = deriveBillingGroup(item);

      const matchKeyword =
        !keyword ||
        String(item.studentId || "").toLowerCase().includes(keyword) ||
        String(item.fullName || "").toLowerCase().includes(keyword) ||
        String(item.className || "").toLowerCase().includes(keyword) ||
        String(item.email || "").toLowerCase().includes(keyword) ||
        String(item.phone || "").toLowerCase().includes(keyword) ||
        String(item.city || "").toLowerCase().includes(keyword) ||
        String(item.program || "").toLowerCase().includes(keyword);

      const matchBillingGroup =
        billingGroupFilter === "all" || billingGroup === billingGroupFilter;

      if (viewFromQuery === "followup") {
        return (
          matchKeyword &&
          (billingGroup === "unpaid" ||
            billingGroup === "expiring" ||
            billingGroup === "expired")
        );
      }

      return matchKeyword && matchBillingGroup;
    });
  }, [members, search, billingGroupFilter, viewFromQuery]);

  const filteredPayments = useMemo(() => {
    const keyword = paymentSearch.trim().toLowerCase();

    const result = payments.filter((item) => {
      const matchKeyword =
        !keyword ||
        item.studentId.toLowerCase().includes(keyword) ||
        item.fullName.toLowerCase().includes(keyword) ||
        item.program.toLowerCase().includes(keyword) ||
        item.billingPeriod.toLowerCase().includes(keyword) ||
        item.bank.toLowerCase().includes(keyword) ||
        item.status.toLowerCase().includes(keyword);

      const matchContext =
        !queryContextActive ||
        matchPaymentContext(item, {
          studentId: studentIdFromQuery,
          fullName: fullNameFromQuery,
          program: programFromQuery,
        });

      const normalizedStatus = normalizeKey(item.status);

      const matchDeskView =
        viewFromQuery === "all"
          ? true
          : viewFromQuery === "paid"
            ? normalizedStatus === "paid"
            : viewFromQuery === "pending"
              ? normalizedStatus === "pending_review"
              : true;

      return matchKeyword && matchContext && matchDeskView;
    });

    return result.sort((a, b) => {
      const aPriority = matchPaymentContext(a, {
        studentId: studentIdFromQuery,
        fullName: fullNameFromQuery,
        program: programFromQuery,
      })
        ? 1
        : 0;
      const bPriority = matchPaymentContext(b, {
        studentId: studentIdFromQuery,
        fullName: fullNameFromQuery,
        program: programFromQuery,
      })
        ? 1
        : 0;

      if (aPriority !== bPriority) {
        return bPriority - aPriority;
      }

      const aDate = new Date(a.paymentDate || a.createdAt || 0).getTime();
      const bDate = new Date(b.paymentDate || b.createdAt || 0).getTime();
      return bDate - aDate;
    });
  }, [
    payments,
    paymentSearch,
    queryContextActive,
    studentIdFromQuery,
    fullNameFromQuery,
    programFromQuery,
    viewFromQuery,
  ]);

  const filteredImportRows = useMemo(() => {
    const keyword = importSearch.trim().toLowerCase();

    return importRows.filter((row) => {
      const matchesFilter =
        importFilter === "all" ? true : row.status === importFilter;

      const matchesKeyword =
        !keyword ||
        row.studentId.toLowerCase().includes(keyword) ||
        row.excelName.toLowerCase().includes(keyword) ||
        row.systemName.toLowerCase().includes(keyword) ||
        row.excelProgram.toLowerCase().includes(keyword) ||
        row.systemProgram.toLowerCase().includes(keyword);

      return matchesFilter && matchesKeyword;
    });
  }, [importRows, importFilter, importSearch]);

  const deskCards = useMemo(
    () => [
      {
        key: "all" as PaymentDeskView,
        title: "Total Pembayaran",
        value: summary?.total ?? 0,
        helper: "Semua histori pembayaran",
        icon: <Wallet className="h-5 w-5" />,
      },
      {
        key: "paid" as PaymentDeskView,
        title: "Sudah Dibayar",
        value: summary?.totalPaid ?? 0,
        helper: "Pembayaran sudah dikonfirmasi",
        icon: <CheckCircle2 className="h-5 w-5" />,
      },
      {
        key: "pending" as PaymentDeskView,
        title: "Perlu Review",
        value: summary?.totalPendingReview ?? 0,
        helper: "Menunggu validasi admin",
        icon: <ShieldCheck className="h-5 w-5" />,
      },
      {
        key: "followup" as PaymentDeskView,
        title: "Perlu Follow-up",
        value: memberSummary.followup,
        helper: "Belum bayar, hampir habis, atau expired",
        icon: <AlertTriangle className="h-5 w-5" />,
      },
    ],
    [summary, memberSummary.followup],
  );

  function resetForm(
    student?: MemberItem | null,
    manualPreset?: {
      studentId?: string;
      fullName?: string;
      program?: ProgramCode;
    },
  ) {
    const nextProgram =
      student?.program && student.program !== "UNKNOWN"
        ? student.program
        : manualPreset?.program || "OSHA";

    const nextBillingPeriod =
      student?.billingPeriod && student.billingPeriod !== "unknown"
        ? student.billingPeriod
        : "monthly";

    setProgram(nextProgram);
    setBillingPeriod(nextBillingPeriod);
    setPaymentDate(today);
    setPeriodStart(today);
    setBank("BCA");
    setPaymentMethod("transfer");
    setProofUrl("");
    setNote("");
    setBonusDays(0);
    setManualAmount("");
    setStatus("paid");
    setManualStudentId(manualPreset?.studentId || "");
    setManualStudentName(manualPreset?.fullName || "");
  }

  function openPaymentModal(student: MemberItem) {
    setStudentMode("card");
    setSelectedStudent(student);
    setManualStudentId("");
    setManualStudentName("");
    resetForm(student);
    setShowModal(true);
  }

  function openManualPaymentModal() {
    setStudentMode("manual");
    setSelectedStudent(null);
    resetForm(null, {
      studentId: studentIdFromQuery || "",
      fullName: fullNameFromQuery || "",
      program: isValidProgramCode(programFromQuery) ? programFromQuery : undefined,
    });
    setShowModal(true);
  }

  function closePaymentModal() {
    if (isSubmitting) return;
    setShowModal(false);
    setSelectedStudent(null);
    setStudentMode("card");
    setManualStudentId("");
    setManualStudentName("");
  }

  function resetImportState() {
    setImportStep(1);
    setImportFileName("");
    setImportPreview(null);
    setImportRows([]);
    setImportFilter("all");
    setImportSearch("");
    setImportReviewRows(true);
    setRebuildBillingSnapshots(true);
    setImportResult(null);
    if (importFileInputRef.current) {
      importFileInputRef.current.value = "";
    }
  }

  function openImportModal() {
    resetImportState();
    setShowImportModal(true);
  }

  function closeImportModal() {
    if (isImporting) return;
    setShowImportModal(false);
    resetImportState();
  }

  async function handleImportFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsImporting(true);
      setError("");
      setSuccessMessage("");
      setImportFileName(file.name);

      const formData = new FormData();
      formData.append("action", "preview");
      formData.append("file", file);

      const response = await fetch("/api/payments/import", {
        method: "POST",
        body: formData,
      });

      const json = (await response.json()) as ImportPreviewResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal membaca preview import.");
      }

      setImportPreview(json);
      setImportRows(Array.isArray(json.rows) ? json.rows : []);
      setImportStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca file import.");
    } finally {
      setIsImporting(false);
    }
  }

  async function commitImport() {
    try {
      setIsImporting(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/payments/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "commit",
          fileName: importFileName,
          actorName: "admin-payments-page",
          rows: importRows,
          options: {
            importReviewRows,
            rebuildBillingSnapshots,
          },
        }),
      });

      const json = (await response.json()) as ImportCommitResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal commit import.");
      }

      setImportResult(json);
      setImportStep(4);
      setSuccessMessage("Import pembayaran berhasil diproses.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal commit import.");
    } finally {
      setIsImporting(false);
    }
  }

  async function submitPayment() {
    try {
      const effectiveStudentId =
        studentMode === "manual"
          ? manualStudentId.trim()
          : selectedStudent?.studentId ?? "";

      const effectiveFullName =
        studentMode === "manual"
          ? manualStudentName.trim()
          : selectedStudent?.fullName ?? "";

      if (!effectiveStudentId) {
        throw new Error("Student ID wajib diisi.");
      }

      if (!effectiveFullName) {
        throw new Error("Nama siswa wajib diisi.");
      }

      if (finalAmount <= 0) {
        throw new Error("Nominal bayar wajib lebih dari 0.");
      }

      setIsSubmitting(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentId: effectiveStudentId,
          fullName: effectiveFullName,
          program,
          billingPeriod,
          amount: finalAmount,
          paymentDate,
          periodStart,
          bank,
          paymentMethod,
          proofUrl,
          note,
          bonusDays,
          actorName: "admin-payments-page",
          status,
        }),
      });

      const json = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };

      if (!response.ok || !json.ok) {
        throw new Error(json.message || "Gagal simpan pembayaran");
      }

      setSuccessMessage(json.message || "Pembayaran berhasil disimpan.");
      closePaymentModal();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal simpan pembayaran");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <DashboardShell>
        <Topbar title="Payments" subtitle="Memuat histori pembayaran admin." />
        <LoadingState title="Memuat payments" />
      </DashboardShell>
    );
  }

  if (error && !members.length && !payments.length) {
    return (
      <DashboardShell>
        <Topbar title="Payments" subtitle="Histori pembayaran admin." />
        <ErrorState
          title="Gagal memuat payments"
          description={error}
          onAction={() => void loadAll()}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <Topbar
        title="Payments"
        subtitle="Admin mencatat pembayaran manual dari WA, lalu sistem memperbarui billing siswa dan member access."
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
                  Payment desk sedang difokuskan ke{" "}
                  <span className="font-medium text-[var(--foreground)]">
                    {fullNameFromQuery || studentIdFromQuery}
                  </span>
                  {studentIdFromQuery ? ` • ${studentIdFromQuery}` : ""}
                  {programFromQuery ? ` • ${programFromQuery}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={openManualPaymentModal}>
                  <Plus className="h-4 w-4" />
                  Input untuk siswa ini
                </Button>

                <Link href="/admin/payments">
                  <Button variant="secondary">
                    <X className="h-4 w-4" />
                    Lepas konteks
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : null}

        <div className="aeen-brand-panel aeen-premium-border overflow-hidden rounded-[28px] p-4.5 shadow-[var(--shadow-brand)] sm:p-5">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-2.5 inline-flex h-7 items-center gap-1.5 rounded-full border border-[rgba(37,134,154,0.18)] bg-[rgba(37,134,154,0.08)] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                <Wallet className="h-3.5 w-3.5" />
                Admin Payment Desk
              </div>

              <h2 className="text-[28px] font-semibold tracking-tight leading-tight text-[var(--foreground)] sm:text-[32px]">
                Pembayaran dicatat admin, bukan siswa
              </h2>

              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[var(--muted-foreground)] sm:text-[14px]">
                Cocok untuk alur sekarang: siswa konfirmasi lewat WA, lalu admin
                yang input, validasi, dan mengaktifkan periode akses.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" onClick={() => void loadAll()}>
                <RefreshCcw className="h-4 w-4" />
                Refresh
              </Button>
              <Button variant="secondary" onClick={openImportModal}>
                <FileSpreadsheet className="h-4 w-4" />
                Import Excel
              </Button>
              <Button onClick={openManualPaymentModal}>
                <Plus className="h-4 w-4" />
                Input Manual
              </Button>
            </div>
          </div>
        </div>

        {successMessage ? (
          <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </div>
        ) : null}

        {error ? (
          <div className="rounded-[20px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {deskCards.map((card) => {
            const active = viewFromQuery === card.key;

            return (
              <button
                key={card.key}
                type="button"
                onClick={() => updateDeskView(card.key)}
                className="text-left"
              >
                <div
                  className={
                    active
                      ? "rounded-[24px] ring-2 ring-[rgba(37,134,154,0.22)] ring-offset-2 ring-offset-transparent"
                      : ""
                  }
                >
                  <PremiumCard className="h-full transition hover:-translate-y-[1px] hover:shadow-sm">
                    <PremiumCardBody className="py-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                          {card.icon}
                        </div>
                        {active ? (
                          <span className="rounded-full border border-[rgba(37,134,154,0.2)] bg-[rgba(37,134,154,0.08)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                            Aktif
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-5 text-sm text-[var(--muted-foreground)]">
                        {card.title}
                      </p>
                      <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                        {card.value}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                        {card.helper}
                      </p>
                    </PremiumCardBody>
                  </PremiumCard>
                </div>
              </button>
            );
          })}
        </div>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Bulk Import Pembayaran"
            title="Import excel untuk transaksi massal"
            description="1 sheet, 1 transaksi = 1 baris, studentId jadi kunci utama pencocokan."
          />
          <PremiumCardBody className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 text-sm text-[var(--muted-foreground)]">
              <p>• Upload masuk ke payments, bukan ke students.</p>
              <p>• Nama siswa dan program hanya pembanding visual.</p>
              <p>• Sesudah import, snapshot billing siswa bisa diperbarui otomatis.</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={openImportModal}>
                <Upload className="h-4 w-4" />
                Mulai Import
              </Button>
            </div>
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Cari Siswa"
            title={
              queryContextActive
                ? "Siswa terkait sudah difokuskan otomatis"
                : viewFromQuery === "followup"
                  ? "Daftar siswa yang perlu follow-up"
                  : "Pilih siswa, kelompokkan status billing, lalu tindak lanjuti"
            }
            description={
              queryContextActive
                ? "Saat dibuka dari detail siswa, daftar ini hanya menampilkan siswa terkait agar admin tidak perlu cari ulang."
                : viewFromQuery === "followup"
                  ? "Menampilkan siswa dengan status belum bayar, hampir habis, atau expired."
                  : "Kalau tidak ketemu, gunakan tombol Input Manual di kanan atas."
            }
          />
          <PremiumCardBody className="space-y-4">
            {!queryContextActive ? (
              <>
                {viewFromQuery !== "followup" ? (
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["all", `Semua (${memberSummary.all})`],
                        ["unpaid", `Belum Bayar (${memberSummary.unpaid})`],
                        ["active", `Aktif (${memberSummary.active})`],
                        ["expiring", `Hampir Habis (${memberSummary.expiring})`],
                        ["expired", `Expired (${memberSummary.expired})`],
                      ] as Array<[BillingGroup, string]>
                    ).map(([value, label]) => {
                      const active = billingGroupFilter === value;

                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setBillingGroupFilter(value)}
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
                ) : null}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, student ID, class, email, phone, program"
                    className="pl-10"
                  />
                </div>
              </>
            ) : null}

            {filteredMembers.length ? (
              filteredMembers.slice(0, 200).map((item) => {
                const billingGroup = deriveBillingGroup(item);

                return (
                  <div
                    key={item.studentId}
                    className="rounded-[20px] border border-[var(--border)] bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[15px] font-semibold text-[var(--foreground)]">
                            {item.fullName}
                          </p>
                          <StatusPill value={item.memberStatus} />
                          <StatusPill value={item.program} />
                          <StatusPill value={item.billingPeriod} />
                          {item.source === "student_only" ? (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-600">
                              Belum jadi member
                            </span>
                          ) : null}
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold ${getBillingBadgeClass(
                              billingGroup,
                            )}`}
                          >
                            {getBillingLabel(billingGroup)}
                          </span>
                        </div>

                        <p className="mt-1 text-[12px] leading-5 text-[var(--muted-foreground)]">
                          {item.studentId}
                          {item.className ? ` • ${item.className}` : ""}
                          {item.city ? ` • ${item.city}` : ""}
                          {item.email ? ` • ${item.email}` : ""}
                          {item.phone ? ` • ${item.phone}` : ""}
                        </p>
                      </div>

                      <div className="grid gap-2 rounded-[18px] bg-[var(--muted)] p-3 text-[12px] text-[var(--muted-foreground)] xl:min-w-[360px]">
                        <div className="flex items-center justify-between gap-3">
                          <span>Billing</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.source === "student_only"
                              ? "Belum setup member"
                              : item.billingStatus || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Billing Group</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {getBillingLabel(billingGroup)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Next Due</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.nextDueDate || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span>Initial Payment</span>
                          <span className="font-medium text-[var(--foreground)]">
                            {item.source === "student_only"
                              ? "Belum ada member record"
                              : item.initialPaymentStatus || "-"}
                          </span>
                        </div>

                        <div className="mt-2 flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              const link = buildWhatsAppLink(item, billingGroup);

                              if (!link) {
                                alert("Nomor HP siswa tidak tersedia.");
                                return;
                              }

                              window.open(link, "_blank");
                            }}
                          >
                            💬 Tagih WA
                          </Button>

                          <Button onClick={() => openPaymentModal(item)}>
                            <CreditCard className="h-4 w-4" />
                            Bayar
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                {queryContextActive
                  ? "Tidak ditemukan data member yang cocok dengan konteks siswa ini."
                  : viewFromQuery === "followup"
                    ? "Tidak ada siswa yang perlu follow-up saat ini."
                    : "Tidak ada siswa yang cocok dengan filter. Gunakan tombol Input Manual bila perlu."}
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Search Payments"
            title={
              queryContextActive
                ? "Histori pembayaran siswa ini"
                : viewFromQuery === "paid"
                  ? "Histori pembayaran yang sudah dibayar"
                  : viewFromQuery === "pending"
                    ? "Histori pembayaran yang perlu review"
                    : "Cari histori pembayaran"
            }
            description={
              queryContextActive
                ? "Saat datang dari detail siswa, histori pembayaran langsung dipersempit ke siswa terkait."
                : viewFromQuery === "paid"
                  ? "Menampilkan pembayaran berstatus paid."
                  : viewFromQuery === "pending"
                    ? "Menampilkan pembayaran berstatus pending review."
                    : "Cari berdasarkan student ID, nama, program, billing, bank, atau status."
            }
          />
          <PremiumCardBody>
            {!queryContextActive ? (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                <Input
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="Cari student ID, nama, program, bank, status"
                  className="pl-10"
                />
              </div>
            ) : (
              <div className="rounded-[16px] border border-[rgba(37,134,154,0.16)] bg-[rgba(37,134,154,0.05)] px-4 py-3 text-sm text-[var(--muted-foreground)]">
                Menampilkan histori pembayaran untuk{" "}
                <span className="font-medium text-[var(--foreground)]">
                  {fullNameFromQuery || studentIdFromQuery}
                </span>
                .
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>

        <PremiumCard>
          <PremiumCardHeader
            eyebrow="Payment Table"
            title="Histori pembayaran"
            description="Setiap pembayaran akan memperbarui billing siswa dan member access."
          />
          <PremiumCardBody>
            {filteredPayments.length ? (
              <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="min-w-[1180px] w-full border-collapse">
                    <thead className="bg-slate-50">
                      <tr className="border-b border-slate-200 text-left">
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Siswa
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Program
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Jenis
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Nominal
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Tanggal Bayar
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Periode
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Bonus
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Akses Akhir
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Bank / Metode
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Status
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          Catatan
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayments.map((item, index) => (
                        <tr
                          key={item.id}
                          className={
                            index !== filteredPayments.length - 1
                              ? "border-b border-slate-200"
                              : ""
                          }
                        >
                          <td className="px-4 py-4 align-top">
                            <div className="text-sm font-semibold text-[var(--foreground)]">
                              {item.fullName || item.studentId}
                            </div>
                            <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                              {item.studentId}
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <StatusPill value={item.program} />
                          </td>
                          <td className="px-4 py-4 align-top">
                            <StatusPill value={item.billingPeriod} />
                          </td>
                          <td className="px-4 py-4 align-top text-sm font-semibold text-[var(--foreground)]">
                            {formatCurrency(item.amount)}
                          </td>
                          <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                            {formatDateLabel(item.paymentDate)}
                          </td>
                          <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                            {formatDateLabel(item.periodStart)} –{" "}
                            {formatDateLabel(item.periodEnd)}
                          </td>
                          <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                            {item.bonusDays || 0} hari
                          </td>
                          <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                            {formatDateLabel(item.accessEndAt)}
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="text-sm text-[var(--foreground)]">
                              {item.bank || "-"}
                            </div>
                            <div className="mt-1 text-xs text-[var(--muted-foreground)]">
                              {item.paymentMethod || "-"}
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <StatusPill value={item.status} />
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="max-w-[260px] text-sm text-[var(--foreground)]">
                              {item.note || "-"}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-[18px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-5 text-sm text-[var(--muted-foreground)]">
                {queryContextActive
                  ? "Belum ada histori pembayaran yang cocok untuk siswa ini."
                  : viewFromQuery === "paid"
                    ? "Belum ada pembayaran paid yang cocok."
                    : viewFromQuery === "pending"
                      ? "Belum ada pembayaran pending review yang cocok."
                      : "Belum ada pembayaran yang cocok dengan pencarian."}
              </div>
            )}
          </PremiumCardBody>
        </PremiumCard>

        {showImportModal ? (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 p-4"
            onClick={closeImportModal}
          >
            <div className="flex min-h-[calc(100vh-2rem)] items-start justify-center">
              <div
                className="my-4 flex w-full max-w-6xl flex-col rounded-[28px] bg-white shadow-2xl max-h-[calc(100vh-2rem)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] p-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                      Import Pembayaran
                    </p>
                    <h3 className="mt-1 text-[24px] font-semibold text-[var(--foreground)]">
                      Bulk import pembayaran via Excel
                    </h3>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      1 sheet • 1 transaksi = 1 baris • studentId jadi primary key pencocokan
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeImportModal}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--foreground)] transition hover:bg-[var(--muted)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="border-b border-[var(--border)] px-5 py-3">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        [1, "Upload File"],
                        [2, "Preview & Validasi"],
                        [3, "Konfirmasi"],
                        [4, "Hasil Import"],
                      ] as const
                    ).map(([stepValue, label]) => {
                      const active = importStep === stepValue;
                      const done = importStep > stepValue;

                      return (
                        <div
                          key={stepValue}
                          className={
                            active
                              ? "inline-flex items-center rounded-full border border-[rgba(37,134,154,0.24)] bg-[rgba(37,134,154,0.1)] px-4 py-2 text-sm font-medium text-[var(--brand-primary-strong)]"
                              : done
                                ? "inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700"
                                : "inline-flex items-center rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--muted-foreground)]"
                          }
                        >
                          {label}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {importStep === 1 ? (
                    <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
                      <div className="rounded-[24px] border border-dashed border-[var(--border)] bg-[var(--muted)] p-6">
                        <div className="flex h-full flex-col items-center justify-center text-center">
                          <div className="rounded-2xl bg-white p-4 shadow-sm">
                            <Upload className="h-8 w-8 text-[var(--brand-primary-strong)]" />
                          </div>
                          <h4 className="mt-4 text-lg font-semibold text-[var(--foreground)]">
                            Upload file Excel pembayaran
                          </h4>
                          <p className="mt-2 max-w-md text-sm text-[var(--muted-foreground)]">
                            Gunakan 1 sheet saja. Setiap baris mewakili 1 transaksi pembayaran.
                          </p>

                          <input
                            ref={importFileInputRef}
                            type="file"
                            accept=".xlsx,.xls"
                            className="hidden"
                            onChange={handleImportFileChange}
                          />

                          <div className="mt-5 flex flex-wrap justify-center gap-2">
                            <Button
                              onClick={() => importFileInputRef.current?.click()}
                              disabled={isImporting}
                            >
                              {isImporting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <FileSpreadsheet className="h-4 w-4" />
                              )}
                              Pilih File Excel
                            </Button>
                          </div>

                          {importFileName ? (
                            <div className="mt-4 rounded-[16px] border border-slate-200 bg-white px-4 py-3 text-sm text-[var(--foreground)]">
                              File: <span className="font-medium">{importFileName}</span>
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <PremiumCard>
                          <PremiumCardHeader
                            eyebrow="Aturan Final"
                            title="Format import AEEN"
                            description="Sesuai keputusan UX final yang sudah dikunci."
                          />
                          <PremiumCardBody className="space-y-2 text-sm text-[var(--muted-foreground)]">
                            <p>• 1 sheet saja</p>
                            <p>• 1 transaksi = 1 baris</p>
                            <p>• studentId = primary key pencocokan</p>
                            <p>• namaSiswa dan program = pembanding visual</p>
                            <p>• upload masuk ke payments, bukan ke students</p>
                            <p>• setelah import, snapshot billing siswa bisa diupdate</p>
                          </PremiumCardBody>
                        </PremiumCard>

                        <PremiumCard>
                          <PremiumCardHeader
                            eyebrow="Kolom Wajib"
                            title="Minimal data yang harus ada"
                            description="Kolom lain boleh kosong."
                          />
                          <PremiumCardBody className="space-y-2 text-sm text-[var(--muted-foreground)]">
                            <p>• studentId</p>
                            <p>• tanggalBayar</p>
                            <p>• jenisBayar</p>
                            <p>• periodeAwal</p>
                            <p>• periodeAkhir</p>
                            <p>• status</p>
                          </PremiumCardBody>
                        </PremiumCard>
                      </div>
                    </div>
                  ) : null}

                  {importStep === 2 ? (
                    <div className="space-y-5">
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                          <p className="text-xs text-[var(--muted-foreground)]">Total Baris</p>
                          <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                            {importPreview?.summary?.totalRows ?? 0}
                          </p>
                        </div>
                        <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 p-4">
                          <p className="text-xs text-emerald-700">Valid</p>
                          <p className="mt-2 text-2xl font-semibold text-emerald-700">
                            {importPreview?.summary?.validRows ?? 0}
                          </p>
                        </div>
                        <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-4">
                          <p className="text-xs text-amber-700">Review</p>
                          <p className="mt-2 text-2xl font-semibold text-amber-700">
                            {importPreview?.summary?.reviewRows ?? 0}
                          </p>
                        </div>
                        <div className="rounded-[20px] border border-rose-200 bg-rose-50 p-4">
                          <p className="text-xs text-rose-700">Gagal</p>
                          <p className="mt-2 text-2xl font-semibold text-rose-700">
                            {importPreview?.summary?.failedRows ?? 0}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap gap-2">
                          {(["all", "valid", "review", "failed"] as const).map((value) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => setImportFilter(value)}
                              className={
                                importFilter === value
                                  ? "inline-flex items-center rounded-full border border-[rgba(37,134,154,0.24)] bg-[rgba(37,134,154,0.1)] px-4 py-2 text-sm font-medium text-[var(--brand-primary-strong)]"
                                  : "inline-flex items-center rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--muted-foreground)]"
                              }
                            >
                              {value === "all"
                                ? "Semua"
                                : value === "valid"
                                  ? "Valid"
                                  : value === "review"
                                    ? "Review"
                                    : "Gagal"}
                            </button>
                          ))}
                        </div>

                        <div className="relative min-w-[280px]">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                          <Input
                            value={importSearch}
                            onChange={(e) => setImportSearch(e.target.value)}
                            placeholder="Cari studentId / nama / program"
                            className="pl-10"
                          />
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-[22px] border border-slate-200 bg-white">
                        <div className="overflow-x-auto">
                          <table className="min-w-[1450px] w-full border-collapse">
                            <thead className="bg-slate-50">
                              <tr className="border-b border-slate-200 text-left">
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Baris</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Student ID</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Nama Excel</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Nama Sistem</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Program Excel</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Program Sistem</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Tanggal</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Periode</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Nominal</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Status</th>
                                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Pesan</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredImportRows.map((row, index) => (
                                <tr
                                  key={`${row.rowNumber}-${row.studentId}-${index}`}
                                  className={
                                    index !== filteredImportRows.length - 1
                                      ? "border-b border-slate-200"
                                      : ""
                                  }
                                >
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {row.rowNumber}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm font-medium text-[var(--foreground)]">
                                    {row.studentId || "-"}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {row.excelName || "-"}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {row.systemName || "-"}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {row.excelProgram || "-"}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {row.systemProgram || "-"}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {formatDateLabel(row.paymentDate)}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm text-[var(--foreground)]">
                                    {formatDateLabel(row.periodStart)} – {formatDateLabel(row.periodEnd)}
                                  </td>
                                  <td className="px-4 py-4 align-top text-sm font-medium text-[var(--foreground)]">
                                    {formatCurrency(row.amount)}
                                  </td>
                                  <td className="px-4 py-4 align-top">
                                    <span
                                      className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold ${getImportStatusBadgeClass(
                                        row.status,
                                      )}`}
                                    >
                                      {getImportStatusLabel(row.status)}
                                    </span>
                                  </td>
                                  <td className="px-4 py-4 align-top">
                                    <div className="max-w-[320px] text-sm text-[var(--foreground)]">
                                      {row.messages.length ? row.messages.join(" • ") : "-"}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {importStep === 3 ? (
                    <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
                      <PremiumCard>
                        <PremiumCardHeader
                          eyebrow="Konfirmasi"
                          title="Cek sebelum commit import"
                          description="Rows gagal akan dilewati otomatis."
                        />
                        <PremiumCardBody className="space-y-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
                              <p className="text-xs text-[var(--muted-foreground)]">Total Rows</p>
                              <p className="mt-2 text-xl font-semibold text-[var(--foreground)]">
                                {importPreview?.summary?.totalRows ?? 0}
                              </p>
                            </div>
                            <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 p-4">
                              <p className="text-xs text-emerald-700">Siap Diimport</p>
                              <p className="mt-2 text-xl font-semibold text-emerald-700">
                                {(importPreview?.summary?.validRows ?? 0) +
                                  (importReviewRows ? importPreview?.summary?.reviewRows ?? 0 : 0)}
                              </p>
                            </div>
                          </div>

                          <label className="flex items-start gap-3 rounded-[16px] border border-slate-200 bg-slate-50 p-4 text-sm text-[var(--foreground)]">
                            <input
                              type="checkbox"
                              checked={importReviewRows}
                              onChange={(e) => setImportReviewRows(e.target.checked)}
                              className="mt-1"
                            />
                            <span>
                              Import juga baris <strong>review</strong> (nama / program beda tapi studentId cocok)
                            </span>
                          </label>

                          <label className="flex items-start gap-3 rounded-[16px] border border-slate-200 bg-slate-50 p-4 text-sm text-[var(--foreground)]">
                            <input
                              type="checkbox"
                              checked={rebuildBillingSnapshots}
                              onChange={(e) => setRebuildBillingSnapshots(e.target.checked)}
                              className="mt-1"
                            />
                            <span>
                              Update snapshot billing siswa sesudah import selesai
                            </span>
                          </label>
                        </PremiumCardBody>
                      </PremiumCard>

                      <PremiumCard>
                        <PremiumCardHeader
                          eyebrow="Ringkasan"
                          title="Dampak import"
                          description="Import masuk ke payments, bukan ke master students."
                        />
                        <PremiumCardBody className="space-y-3 text-sm text-[var(--muted-foreground)]">
                          <p>• Riwayat pembayaran akan bertambah per transaksi.</p>
                          <p>• Student ID adalah penentu utama pencocokan.</p>
                          <p>• Nama siswa dan program hanya menjadi pembanding visual.</p>
                          <p>• Billing siswa akan mengikuti pembayaran valid terbaru bila opsi update billing aktif.</p>
                          <p>• Baris gagal tidak akan diimport.</p>
                        </PremiumCardBody>
                      </PremiumCard>
                    </div>
                  ) : null}

                  {importStep === 4 ? (
                    <div className="space-y-5">
                      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
                          <p className="text-xs text-[var(--muted-foreground)]">Total Rows</p>
                          <p className="mt-2 text-2xl font-semibold text-[var(--foreground)]">
                            {importResult?.summary?.totalRows ?? 0}
                          </p>
                        </div>
                        <div className="rounded-[20px] border border-emerald-200 bg-emerald-50 p-4">
                          <p className="text-xs text-emerald-700">Berhasil</p>
                          <p className="mt-2 text-2xl font-semibold text-emerald-700">
                            {importResult?.summary?.importedRows ?? 0}
                          </p>
                        </div>
                        <div className="rounded-[20px] border border-amber-200 bg-amber-50 p-4">
                          <p className="text-xs text-amber-700">Dilewati</p>
                          <p className="mt-2 text-2xl font-semibold text-amber-700">
                            {importResult?.summary?.skippedRows ?? 0}
                          </p>
                        </div>
                        <div className="rounded-[20px] border border-rose-200 bg-rose-50 p-4">
                          <p className="text-xs text-rose-700">Gagal</p>
                          <p className="mt-2 text-2xl font-semibold text-rose-700">
                            {importResult?.summary?.failedRows ?? 0}
                          </p>
                        </div>
                      </div>

                      <PremiumCard>
                        <PremiumCardHeader
                          eyebrow="Batch Result"
                          title="Hasil import"
                          description={`Batch ID: ${importResult?.importBatchId || "-"}`}
                        />
                        <PremiumCardBody className="space-y-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
                              <p className="text-xs text-[var(--muted-foreground)]">Student Terdampak</p>
                              <p className="mt-2 text-xl font-semibold text-[var(--foreground)]">
                                {importResult?.summary?.touchedStudents ?? 0}
                              </p>
                            </div>
                            <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
                              <p className="text-xs text-[var(--muted-foreground)]">File</p>
                              <p className="mt-2 text-sm font-medium text-[var(--foreground)]">
                                {importFileName || "-"}
                              </p>
                            </div>
                          </div>

                          {importResult?.failed?.length ? (
                            <div className="overflow-hidden rounded-[20px] border border-rose-200 bg-white">
                              <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                                Gagal Diproses
                              </div>
                              <div className="divide-y divide-slate-200">
                                {importResult.failed.map((item, index) => (
                                  <div key={`${item.rowNumber}-${item.studentId}-${index}`} className="px-4 py-3 text-sm">
                                    <span className="font-medium text-[var(--foreground)]">
                                      Row {item.rowNumber || "-"} • {item.studentId || "-"}
                                    </span>
                                    <div className="mt-1 text-[var(--muted-foreground)]">
                                      {item.message}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-[18px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                              Tidak ada baris gagal saat commit import.
                            </div>
                          )}
                        </PremiumCardBody>
                      </PremiumCard>
                    </div>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap justify-between gap-2.5 border-t border-[var(--border)] bg-white p-5">
                  <div className="flex gap-2">
                    {importStep > 1 && importStep < 4 ? (
                      <Button
                        variant="secondary"
                        onClick={() => setImportStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : prev))}
                        disabled={isImporting}
                      >
                        Kembali
                      </Button>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button variant="secondary" onClick={closeImportModal} disabled={isImporting}>
                      {importStep === 4 ? "Tutup" : "Batal"}
                    </Button>

                    {importStep === 2 ? (
                      <Button
                        onClick={() => setImportStep(3)}
                        disabled={isImporting || !importRows.length}
                      >
                        Lanjut Konfirmasi
                      </Button>
                    ) : null}

                    {importStep === 3 ? (
                      <Button onClick={() => void commitImport()} disabled={isImporting}>
                        {isImporting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileSpreadsheet className="h-4 w-4" />
                        )}
                        Import Sekarang
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {showModal ? (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 p-4"
            onClick={closePaymentModal}
          >
            <div className="flex min-h-[calc(100vh-2rem)] items-start justify-center">
              <div
                className="my-4 flex w-full max-w-3xl flex-col rounded-[28px] bg-white shadow-2xl max-h-[calc(100vh-2rem)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] p-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-primary-strong)]">
                      Tambah Pembayaran
                    </p>

                    {studentMode === "card" && selectedStudent ? (
                      <>
                        <h3 className="mt-1 text-[24px] font-semibold text-[var(--foreground)]">
                          {selectedStudent.fullName}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                          {selectedStudent.studentId}
                          {selectedStudent.className
                            ? ` • ${selectedStudent.className}`
                            : ""}
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="mt-1 text-[24px] font-semibold text-[var(--foreground)]">
                          Input Manual Siswa
                        </h3>
                        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                          Data siswa sudah diprefill dari halaman sebelumnya bila tersedia.
                        </p>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={closePaymentModal}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border)] bg-white text-[var(--foreground)] transition hover:bg-[var(--muted)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 pr-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {studentMode === "manual" ? (
                      <>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-[var(--foreground)]">
                            Student ID
                          </label>
                          <Input
                            value={manualStudentId}
                            onChange={(e) => setManualStudentId(e.target.value)}
                            placeholder="RQA-26-0001"
                          />
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-medium text-[var(--foreground)]">
                            Nama Siswa
                          </label>
                          <Input
                            value={manualStudentName}
                            onChange={(e) => setManualStudentName(e.target.value)}
                            placeholder="Nama lengkap siswa"
                          />
                        </div>
                      </>
                    ) : null}

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Program
                      </label>
                      <select
                        value={program}
                        onChange={(e) => setProgram(e.target.value as ProgramCode)}
                        className="h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm outline-none"
                      >
                        <option value="RQA">RQA</option>
                        <option value="LITE">LITE</option>
                        <option value="TNO">TNO</option>
                        <option value="OSHA">OSHA</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Jenis Bayar
                      </label>
                      <select
                        value={billingPeriod}
                        onChange={(e) =>
                          setBillingPeriod(e.target.value as BillingPeriod)
                        }
                        className="h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm outline-none"
                      >
                        <option value="monthly">Bulanan</option>
                        <option value="quarterly">3 Bulanan</option>
                        <option value="semester">Semester</option>
                        <option value="yearly">Tahunan</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Tanggal Bayar
                      </label>
                      <Input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Periode Awal
                      </label>
                      <Input
                        type="date"
                        value={periodStart}
                        onChange={(e) => setPeriodStart(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Periode Akhir
                      </label>
                      <Input type="date" value={periodEnd} readOnly />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Bonus Hari
                      </label>
                      <Input
                        type="number"
                        min="0"
                        value={String(bonusDays)}
                        onChange={(e) => setBonusDays(Number(e.target.value || 0))}
                        placeholder="0"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Masa Aktif Akhir
                      </label>
                      <Input type="date" value={accessEndAt} readOnly />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Bank
                      </label>
                      <Input
                        value={bank}
                        onChange={(e) => setBank(e.target.value)}
                        placeholder="BCA / BSI / Mandiri"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Metode Bayar
                      </label>
                      <Input
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        placeholder="transfer / cash / qris"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                        className="h-11 w-full rounded-[14px] border border-[var(--border)] bg-white px-3 text-sm outline-none"
                      >
                        <option value="paid">Paid</option>
                        <option value="pending_review">Pending Review</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Nominal Bayar
                      </label>
                      <Input
                        value={manualAmount}
                        onChange={(e) => setManualAmount(e.target.value)}
                        placeholder={`Auto: ${autoAmount}`}
                      />
                      <p className="text-[12px] text-[var(--muted-foreground)]">
                        Nominal default:{" "}
                        <span className="font-medium text-[var(--foreground)]">
                          {formatCurrency(autoAmount)}
                        </span>
                      </p>
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Bukti Bayar
                      </label>
                      <Input
                        value={proofUrl}
                        onChange={(e) => setProofUrl(e.target.value)}
                        placeholder="Isi link Drive / nama file / catatan resi"
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <label className="text-sm font-medium text-[var(--foreground)]">
                        Catatan
                      </label>
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Catatan admin, promo, kompensasi, pindah program, dll"
                        className="min-h-[110px] w-full rounded-[16px] border border-[var(--border)] bg-white px-3 py-3 text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 rounded-[18px] bg-[var(--muted)] p-4 text-[13px] text-[var(--muted-foreground)] md:grid-cols-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <Wallet className="h-4 w-4" />
                        Siswa
                      </span>
                      <span className="font-medium text-[var(--foreground)]">
                        {studentMode === "manual"
                          ? manualStudentName || "-"
                          : selectedStudent?.fullName || "-"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4" />
                        Jenis Bayar
                      </span>
                      <span className="font-medium text-[var(--foreground)]">
                        {billingPeriod}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <CalendarDays className="h-4 w-4" />
                        Periode
                      </span>
                      <span className="font-medium text-[var(--foreground)]">
                        {periodStart} s/d {periodEnd}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        Nominal Final
                      </span>
                      <span className="font-medium text-[var(--foreground)]">
                        {formatCurrency(finalAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-[var(--border)] bg-white p-5">
                  <Button variant="secondary" onClick={closePaymentModal}>
                    Batal
                  </Button>
                  <Button
                    onClick={() => void submitPayment()}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    Simpan Pembayaran
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </DashboardShell>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell>
          <Topbar title="Payments" subtitle="Memuat histori pembayaran admin." />
          <LoadingState title="Memuat halaman pembayaran" />
        </DashboardShell>
      }
    >
      <AdminPaymentsPageContent />
    </Suspense>
  );
}