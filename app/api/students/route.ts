import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getStudentOperationalData,
  upsertStudent,
} from "@/lib/modules/students/student-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { getServerDocRef } from "@/lib/firestore/server-collections";
import { listStudentActiveScheduleAssignments } from "@/lib/modules/students/student-schedule-repository";
import type { StudentScheduleAssignment } from "@/types/student-schedule";
import type { StudentRecord } from "@/types/student";

type TabRisk = "all" | "safe" | "attention" | "critical";
type BillingGroup = "all" | "unpaid" | "active" | "expiring" | "expired";
type SortKey = "fullName" | "program" | "billingStatus" | "riskScore";
type SortDirection = "asc" | "desc";

type OperationalRow = {
  record: {
    id: string;
    fullName?: string;
    legacyId?: string;
    program?: string;
    phone?: string;
    email?: string;
    className?: string;
    teacher?: string;
    parentName?: string;
    status?: string;
    isDeleted?: boolean;
    city?: string;
    preferredDay?: string;
    preferredTime?: string;
    gender?: string;
    startDate?: string;
    billing?: {
      nextDueDate?: string;
      currentStatus?: string;
    };
    paymentDate?: string;
    attendanceSummary?: {
      attended?: number;
      noShow?: number;
    };
  };
  riskLevel?: string;
  riskScore?: number;
  attendedCount?: number;
  noShowCount?: number;
  presentNoSetoranCount?: number;
  attendanceRate?: number;
  unpaidInvoiceCount?: number;
  overdueInvoiceCount?: number;
  latestPaymentDate?: string;
  paymentCount?: number;
  activeSchedules?: StudentScheduleAssignment[];
  billingStatusLabel?: string;
  billingStatusHint?: string;
};

type SearchScoredRow = OperationalRow & {
  __searchRank?: number;
};

type CreateStudentBody = {
  fullName?: string;
  phone?: string;
  email?: string;
  city?: string;
  className?: string;
  parentName?: string;
  gender?: string;
  program?: string;
  preferredDay?: string;
  preferredTime?: string;
  startDate?: string;
};

type FirestoreDocSnapshotLike = {
  exists: boolean;
  data: () => Record<string, unknown> | undefined;
};

type FirestoreTransactionLike = {
  get: (ref: unknown) => Promise<FirestoreDocSnapshotLike>;
  set: (ref: unknown, data: Record<string, unknown>, options?: { merge?: boolean }) => void;
};

type FirestoreLike = {
  runTransaction: <T>(
    updateFn: (transaction: FirestoreTransactionLike) => Promise<T>
  ) => Promise<T>;
};

type DocRefLike = {
  id?: string;
  firestore?: FirestoreLike;
};

const DAYS_ORDER = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const OPERATIONAL_CACHE_TTL_MS = 15_000;

let operationalCache: {
  expiresAt: number;
  rows: OperationalRow[];
} | null = null;

function clean(value?: string | null) {
  return (value || "").trim();
}

function normalizeRisk(value: string): TabRisk {
  if (value === "safe" || value === "attention" || value === "critical") {
    return value;
  }
  return "all";
}

function normalizeBilling(value: string): BillingGroup {
  if (
    value === "unpaid" ||
    value === "active" ||
    value === "expiring" ||
    value === "expired"
  ) {
    return value;
  }
  return "all";
}

function normalizeSortKey(value: string): SortKey {
  if (
    value === "program" ||
    value === "billingStatus" ||
    value === "riskScore"
  ) {
    return value;
  }
  return "fullName";
}

function normalizeSortDirection(value: string): SortDirection {
  return value === "desc" ? "desc" : "asc";
}

function parsePositiveInt(value: string, fallback: number) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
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

function formatDateLabel(value?: string | null) {
  if (!value) return "";

  const parsed = parseDateOnly(value) || new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function diffDaysFromToday(targetDate?: string | null) {
  const date = parseDateOnly(targetDate);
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

function getBillingGroup(item: OperationalRow): Exclude<BillingGroup, "all"> {
  const nextDueDate = item.record?.billing?.nextDueDate || "";
  const days = diffDaysFromToday(nextDueDate);
  const hasOverdue = Number(item.overdueInvoiceCount || 0) > 0;
  const hasUnpaid = Number(item.unpaidInvoiceCount || 0) > 0;
  const hasPaymentHistory =
    Number(item.paymentCount || 0) > 0 || Boolean(item.latestPaymentDate);

  if (!nextDueDate) {
    return "unpaid";
  }

  if (hasOverdue || (days !== null && days < 0)) {
    return "expired";
  }

  if (hasUnpaid && !hasPaymentHistory) {
    return "unpaid";
  }

  if (days !== null && days <= 7) {
    return "expiring";
  }

  if (days !== null && days >= 0) {
    return "active";
  }

  return "unpaid";
}

function getBillingStatusLabel(item: OperationalRow) {
  const group = getBillingGroup(item);

  if (group === "active") return "Aktif";
  if (group === "expiring") return "Hampir Habis";
  if (group === "expired") return "Expired";
  return "Belum";
}

function getBillingStatusHint(item: OperationalRow) {
  const group = getBillingGroup(item);
  const due = formatDateLabel(item.record?.billing?.nextDueDate || "");
  const latestPaid = formatDateLabel(item.latestPaymentDate || "");

  if (group === "active") {
    if (latestPaid && due) {
      return `Bayar terakhir ${latestPaid} • aktif sampai ${due}`;
    }
    if (latestPaid) return `Bayar terakhir ${latestPaid}`;
    if (due) return `Aktif sampai ${due}`;
    return "Pembayaran aktif";
  }

  if (group === "expiring") {
    if (latestPaid && due) {
      return `Bayar terakhir ${latestPaid} • akan berakhir ${due}`;
    }
    if (due) return `Akan berakhir ${due}`;
    return "Hampir habis";
  }

  if (group === "expired") {
    if (latestPaid && due) {
      return `Bayar terakhir ${latestPaid} • berakhir ${due}`;
    }
    if (latestPaid) return `Bayar terakhir ${latestPaid}`;
    if (due) return `Periode berakhir ${due}`;
    return "Sudah melewati periode aktif";
  }

  return latestPaid
    ? `Bayar terakhir ${latestPaid}, namun belum ada periode aktif saat ini`
    : "Belum ada pembayaran aktif";
}

function sortAssignments(assignments: StudentScheduleAssignment[]) {
  return [...assignments].sort((a, b) => {
    const aIndex = DAYS_ORDER.indexOf(a.day);
    const bIndex = DAYS_ORDER.indexOf(b.day);

    if (aIndex !== bIndex) return aIndex - bIndex;
    return String(a.time || "").localeCompare(String(b.time || ""), "id");
  });
}

function isDeletedStudent(item: OperationalRow) {
  return (
    Boolean(item.record?.isDeleted) ||
    String(item.record?.status || "").toLowerCase() === "deleted"
  );
}

function normalizeSearchValue(value: string) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9@\s.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizePhoneForSearch(value: string) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }

  return digits;
}

function normalizePhone(value?: string | null) {
  const digits = String(value || "").replace(/[^\d]/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }

  if (digits.startsWith("62")) {
    return digits;
  }

  return digits;
}

function normalizeTimeValue(value?: string | null) {
  return String(value || "")
    .trim()
    .replace(":", ".")
    .replace(/\s+/g, "");
}

function normalizeProgram(value?: string | null) {
  const normalized = clean(value).toUpperCase();
  if (
    normalized === "RQA" ||
    normalized === "LITE" ||
    normalized === "TNO" ||
    normalized === "OSHA"
  ) {
    return normalized;
  }
  return "OSHA";
}

function getSearchIndex(item: OperationalRow) {
  const id = normalizeSearchValue(item.record?.id || "");
  const legacyId = normalizeSearchValue(item.record?.legacyId || "");
  const fullName = normalizeSearchValue(item.record?.fullName || "");
  const parentName = normalizeSearchValue(item.record?.parentName || "");
  const program = normalizeSearchValue(item.record?.program || "");
  const phone = normalizePhoneForSearch(item.record?.phone || "");
  const email = normalizeSearchValue(item.record?.email || "");
  const className = normalizeSearchValue(item.record?.className || "");
  const teacher = normalizeSearchValue(item.record?.teacher || "");

  const haystack = normalizeSearchValue(
    [
      item.record?.fullName || "",
      item.record?.parentName || "",
      item.record?.program || "",
      item.record?.id || "",
      item.record?.legacyId || "",
      item.record?.phone || "",
      item.record?.email || "",
      item.record?.className || "",
      item.record?.teacher || "",
    ].join(" "),
  );

  return {
    id,
    legacyId,
    fullName,
    parentName,
    program,
    phone,
    email,
    className,
    teacher,
    haystack,
  };
}

function buildSearchRank(item: OperationalRow, search: string) {
  const keyword = normalizeSearchValue(search);
  if (!keyword) return 1;

  const phoneKeyword = normalizePhoneForSearch(search);
  const tokens = keyword.split(" ").filter(Boolean);
  const index = getSearchIndex(item);

  if (index.id === keyword || index.legacyId === keyword) {
    return 1000;
  }

  if (phoneKeyword && index.phone === phoneKeyword) {
    return 950;
  }

  if (index.fullName === keyword) {
    return 900;
  }

  if (index.parentName === keyword) {
    return 880;
  }

  if (index.id.startsWith(keyword) || index.legacyId.startsWith(keyword)) {
    return 860;
  }

  if (phoneKeyword && index.phone.startsWith(phoneKeyword)) {
    return 850;
  }

  if (index.fullName.startsWith(keyword)) {
    return 820;
  }

  if (index.parentName.startsWith(keyword)) {
    return 800;
  }

  if (index.className.startsWith(keyword) || index.teacher.startsWith(keyword)) {
    return 760;
  }

  if (index.program.startsWith(keyword) || index.email.startsWith(keyword)) {
    return 740;
  }

  const fullNameContainsAll =
    tokens.length > 0 && tokens.every((token) => index.fullName.includes(token));
  if (fullNameContainsAll) {
    return 700;
  }

  const parentContainsAll =
    tokens.length > 0 &&
    tokens.every((token) => index.parentName.includes(token));
  if (parentContainsAll) {
    return 680;
  }

  const haystackContainsAll =
    tokens.length > 0 && tokens.every((token) => index.haystack.includes(token));
  if (haystackContainsAll) {
    return 620;
  }

  if (keyword && index.haystack.includes(keyword)) {
    return 560;
  }

  if (phoneKeyword && index.phone.includes(phoneKeyword)) {
    return 540;
  }

  return 0;
}

function getAttendanceRiskTab(item: OperationalRow): Exclude<TabRisk, "all"> {
  const attendanceRate = Number(item.attendanceRate || 0);
  const noShowCount = Number(item.noShowCount || 0);
  const presentNoSetoranCount = Number(item.presentNoSetoranCount || 0);
  const attendedCount = Number(item.attendedCount || 0);

  if (
    attendanceRate < 50 ||
    noShowCount >= 3 ||
    (attendedCount === 0 && (noShowCount > 0 || presentNoSetoranCount > 0))
  ) {
    return "critical";
  }

  if (
    attendanceRate < 80 ||
    noShowCount > 0 ||
    presentNoSetoranCount > 0
  ) {
    return "attention";
  }

  return "safe";
}

function riskRank(item: OperationalRow) {
  const tab = getAttendanceRiskTab(item);
  if (tab === "critical") return 3;
  if (tab === "attention") return 2;
  return 1;
}

function baseCompare(
  a: SearchScoredRow,
  b: SearchScoredRow,
  sortKey: SortKey,
  sortDirection: SortDirection,
) {
  const getValue = (item: SearchScoredRow) => {
    switch (sortKey) {
      case "billingStatus":
        return item.billingStatusLabel || getBillingStatusLabel(item);
      case "riskScore":
        return (
          riskRank(item) * 100000 +
          Number(item.noShowCount || 0) * 1000 +
          Math.max(0, 100 - Number(item.attendanceRate || 0))
        );
      case "program":
        return item.record?.program || "";
      default:
        return item.record?.fullName || "";
    }
  };

  const aValue = getValue(a);
  const bValue = getValue(b);

  const compare =
    typeof aValue === "number" && typeof bValue === "number"
      ? aValue - bValue
      : String(aValue).localeCompare(String(bValue), "id", {
          sensitivity: "base",
        });

  return sortDirection === "asc" ? compare : -compare;
}

async function getOperationalRowsCached() {
  const now = Date.now();

  if (operationalCache && operationalCache.expiresAt > now) {
    return operationalCache.rows;
  }

  const operational = await getStudentOperationalData();
  const rows = (Array.isArray(operational) ? operational : []) as OperationalRow[];

  operationalCache = {
    rows,
    expiresAt: now + OPERATIONAL_CACHE_TTL_MS,
  };

  return rows;
}

function getCounterDocId(program: string, year2Digit: string) {
  return `_meta_counter_${program}_${year2Digit}`;
}

function formatSequence4(sequence: number) {
  return String(sequence).padStart(4, "0");
}

function buildStudentId(program: string, year2Digit: string, sequence: number) {
  return `${program}-${year2Digit}-${formatSequence4(sequence)}`;
}

async function reserveNextStudentId(program: string) {
  const normalizedProgram = normalizeProgram(program);
  const year2Digit = new Date().getFullYear().toString().slice(-2);

  if (!isAdminConfigured()) {
    const fallbackSequence = Math.floor(Math.random() * 9000) + 1;
    return buildStudentId(normalizedProgram, year2Digit, fallbackSequence);
  }

  const counterDocId = getCounterDocId(normalizedProgram, year2Digit);
  const counterRef = getServerDocRef("students", counterDocId, DEFAULT_TENANT_ID) as
    | DocRefLike
    | null;

  if (!counterRef?.firestore) {
    throw new Error("Counter student ID tidak bisa diakses.");
  }

  const nextId = await counterRef.firestore.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(counterRef);
    const data = snapshot.exists ? snapshot.data() || {} : {};
    const lastSequence = Number(data.lastSequence || 0);
    const nextSequence = lastSequence + 1;

    if (nextSequence > 9999) {
      throw new Error(
        `Student ID ${normalizedProgram}-${year2Digit} sudah mencapai batas 9999.`
      );
    }

    const studentId = buildStudentId(normalizedProgram, year2Digit, nextSequence);

    transaction.set(
      counterRef,
      {
        id: counterDocId,
        isMeta: true,
        type: "student-id-counter",
        program: normalizedProgram,
        year: year2Digit,
        lastSequence: nextSequence,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    return studentId;
  });

  return nextId;
}

function buildNewStudentPayload(params: {
  id: string;
  body: CreateStudentBody;
  nowIso: string;
  tenantId?: string;
}): StudentRecord & Record<string, unknown> {
  const { id, body, nowIso } = params;
  const program = normalizeProgram(body.program);
  const startDate = clean(body.startDate) || nowIso.slice(0, 10);

  return {
    id,
    legacyId: "",
    fullName: clean(body.fullName) || "Tanpa Nama",
    parentName: clean(body.parentName),
    phone: normalizePhone(body.phone),
    email: clean(body.email),

    city: clean(body.city),
    preferredDay: clean(body.preferredDay),
    preferredTime: normalizeTimeValue(body.preferredTime),

    program,
    className: clean(body.className),
    teacher: "",

    registrationDate: nowIso.slice(0, 10),
    paymentDate: "",
    scheduleSelectedDate: "",
    startDate,

    initialPaymentStatus: "Belum",
    durationType: "",
    gender: clean(body.gender),

    status: "Aktif",
    riskNote: "",

    attendanceSummary: {
      totalPackage: 0,
      attended: 0,
      noShow: 0,
      remaining: 0,
    },

    tahfizh: {
      latest: "",
      quality: "",
      nextTarget: "",
      note: "",
    },

    murajaah: {
      pages: "",
      quality: "",
      note: "",
    },

    billing: {
      currentStatus: "Unknown",
      nextDueDate: "",
      monthlyFee: "",
    },

    createdAt: nowIso,
    updatedAt: nowIso,

    tenantId: params.tenantId || DEFAULT_TENANT_ID,
    memberStatus: "baru",
    billingStatus: "Belum",
    accessTier: "",
    isDeleted: false,
    updatedBy: "admin-create-student",
  };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const page = parsePositiveInt(searchParams.get("page") || "1", 1);
    const pageSize = Math.min(
      100,
      parsePositiveInt(searchParams.get("pageSize") || "12", 12),
    );
    const search = clean(searchParams.get("search"));
    const risk = normalizeRisk(clean(searchParams.get("risk")));
    const billing = normalizeBilling(clean(searchParams.get("billing")));
    const sortKey = normalizeSortKey(clean(searchParams.get("sortKey")));
    const sortDirection = normalizeSortDirection(
      clean(searchParams.get("sortDirection")),
    );

    let rows = await getOperationalRowsCached();

    rows = rows
      .filter((item) => item?.record?.id)
      .filter((item) => !isDeletedStudent(item))
      .map((item) => {
        const nextItem: OperationalRow = {
          ...item,
          latestPaymentDate: item.latestPaymentDate || item.record?.paymentDate || "",
          paymentCount: Number(item.paymentCount || 0),
        };

        return {
          ...nextItem,
          billingStatusLabel: getBillingStatusLabel(nextItem),
          billingStatusHint: getBillingStatusHint(nextItem),
        };
      });

    const totalStudents = rows.length;

    let baseRows: SearchScoredRow[] = [...rows];

    if (search) {
      baseRows = baseRows
        .map((item) => ({
          ...item,
          __searchRank: buildSearchRank(item, search),
        }))
        .filter((item) => Number(item.__searchRank || 0) > 0);
    }

    if (billing !== "all") {
      baseRows = baseRows.filter((item) => getBillingGroup(item) === billing);
    }

    const summary = {
      baseCount: baseRows.length,
      safeCount: baseRows.filter((item) => getAttendanceRiskTab(item) === "safe")
        .length,
      attentionCount: baseRows.filter(
        (item) => getAttendanceRiskTab(item) === "attention",
      ).length,
      criticalCount: baseRows.filter(
        (item) => getAttendanceRiskTab(item) === "critical",
      ).length,
      billingInactiveCount: baseRows.filter(
        (item) => getBillingStatusLabel(item) !== "Aktif",
      ).length,
    };

    let filtered: SearchScoredRow[] = [...baseRows];

    if (risk !== "all") {
      filtered = filtered.filter((item) => getAttendanceRiskTab(item) === risk);
    }

    filtered.sort((a, b) => {
      if (search && sortKey === "fullName") {
        const rankDiff = Number(b.__searchRank || 0) - Number(a.__searchRank || 0);
        if (rankDiff !== 0) return rankDiff;
      }

      const compare = baseCompare(a, b, sortKey, sortDirection);
      if (compare !== 0) return compare;

      return String(a.record?.fullName || "").localeCompare(
        String(b.record?.fullName || ""),
        "id",
        { sensitivity: "base" },
      );
    });

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);

    const scheduleEntries = await Promise.all(
      pageItems.map(async (item) => {
        try {
          const items = await listStudentActiveScheduleAssignments(item.record.id);
          return [item.record.id, sortAssignments(items)] as const;
        } catch {
          return [item.record.id, []] as const;
        }
      }),
    );

    const scheduleMap = Object.fromEntries(scheduleEntries);

    const paginatedItems = pageItems.map((item) => ({
      ...item,
      activeSchedules: scheduleMap[item.record.id] || [],
    }));

    return NextResponse.json({
      ok: true,
      source: isAdminConfigured() ? "firestore" : "mock",
      totalStudents,
      totalFiltered,
      page: safePage,
      pageSize,
      totalPages,
      summary,
      students: paginatedItems.map((item) => item.record),
      operational: paginatedItems,
    });
  } catch (error) {
    console.error("GET /api/students error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil data siswa",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateStudentBody;
    const fullName = clean(body.fullName);
    const program = normalizeProgram(body.program);

    if (!fullName) {
      return NextResponse.json(
        {
          ok: false,
          message: "Nama siswa wajib diisi.",
        },
        { status: 400 },
      );
    }

    const id = await reserveNextStudentId(program);
    const now = new Date().toISOString();
    const payload = buildNewStudentPayload({
      id,
      body,
      nowIso: now,
      tenantId: DEFAULT_TENANT_ID,
    });

    await upsertStudent(payload as StudentRecord);
    operationalCache = null;

    return NextResponse.json({
      ok: true,
      message: "Siswa berhasil ditambahkan.",
      data: {
        id,
        fullName: payload.fullName,
      },
    });
  } catch (error) {
    console.error("POST /api/students error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Gagal menambah siswa",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}