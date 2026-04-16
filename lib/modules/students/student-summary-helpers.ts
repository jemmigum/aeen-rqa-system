import type {
  StudentBillingStatusKey,
  StudentHistorySummary,
} from "@/types/student-history";

type GenericAttendanceLog = {
  studentId: string;
  studentName?: string;
  sessionDate?: string;
  status?: string;
  learningStatus?: string;
};

type GenericTahfizhLog = {
  studentId: string;
  studentName?: string;
  date?: string;
  surah?: string;
  ayahFrom?: number | string;
  ayahTo?: number | string;
  quality?: string;
};

type GenericMurajaahLog = {
  studentId: string;
  studentName?: string;
  date?: string;
  page?: number | string;
  pageFrom?: number | string;
  pageTo?: number | string;
  durationMinutes?: number;
  quality?: string;
};

type GenericInvoice = {
  studentId?: string;
  studentName?: string;
  dueDate?: string;
  status?: string;
};

type GenericPayment = {
  studentId?: string;
  studentName?: string;
  paymentDate?: string;
};

function normalizeText(value: string) {
  return String(value || "").trim().toLowerCase();
}

function pickLastDate(values: string[]) {
  const valid = values.filter(Boolean).sort();
  return valid.length ? valid[valid.length - 1]! : "";
}

function averageQuality(values: string[]) {
  if (!values.length) return "";

  const normalized = values.map((item) => item.toLowerCase());
  if (normalized.some((item) => item.includes("sangat baik"))) return "Sangat Baik";
  if (normalized.some((item) => item.includes("baik"))) return "Baik";
  if (normalized.some((item) => item.includes("cukup"))) return "Cukup";
  if (normalized.some((item) => item.includes("lemah"))) return "Lemah";

  return values[0] || "";
}

function isAttendancePresent(status?: string) {
  const value = normalizeText(status || "");
  return value === "present" || value === "late_join" || value.includes("hadir");
}

function isAttendanceNoShow(status?: string) {
  const value = normalizeText(status || "");
  return (
    value === "absent_unexcused" ||
    value === "absent_excused" ||
    value.includes("no-show") ||
    value.includes("absent")
  );
}

function isPresentNoSetoran(learningStatus?: string) {
  const value = normalizeText(learningStatus || "");
  return value === "present_no_setoran";
}

function isPaidStatus(status?: string) {
  const value = normalizeText(status || "");
  return value === "paid";
}

function isOverdueStatus(status?: string) {
  const value = normalizeText(status || "");
  return value === "overdue";
}

function isUnpaidStatus(status?: string) {
  return !isPaidStatus(status);
}

function matchByStudent(params: {
  targetStudentId: string;
  targetStudentName?: string;
  rowStudentId?: string;
  rowStudentName?: string;
}) {
  const targetId = normalizeText(params.targetStudentId);
  const targetName = normalizeText(params.targetStudentName || "");
  const rowId = normalizeText(params.rowStudentId || "");
  const rowName = normalizeText(params.rowStudentName || "");

  if (targetId && rowId && targetId === rowId) return true;
  if (targetName && rowName && targetName === rowName) return true;
  return false;
}

function parseDateOnly(value?: string) {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function diffDaysFromToday(targetDate?: string) {
  const date = parseDateOnly(targetDate);
  if (!date) return null;

  const today = new Date();
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const diffMs = startOfTarget.getTime() - startOfToday.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function resolveBillingStatus(params: {
  overdueInvoices: number;
  unpaidInvoices: number;
  paymentCount: number;
  lastPaymentDate: string;
  lastDueDate: string;
}) {
  let statusKey: StudentBillingStatusKey = "belum";
  let statusLabel: "Aktif" | "Hampir Habis" | "Expired" | "Belum" = "Belum";
  let statusHint = "Belum ada pembayaran aktif";

  const days = diffDaysFromToday(params.lastDueDate);

  if (params.lastDueDate) {
    if (params.overdueInvoices > 0 || (days !== null && days < 0)) {
      statusKey = "expired";
      statusLabel = "Expired";
      statusHint = `Periode terakhir berakhir ${params.lastDueDate}`;
      return { statusKey, statusLabel, statusHint };
    }

    if (days !== null && days <= 7) {
      statusKey = "expiring";
      statusLabel = "Hampir Habis";
      statusHint = `Akan berakhir ${params.lastDueDate}`;
      return { statusKey, statusLabel, statusHint };
    }

    if (days !== null && days >= 0) {
      statusKey = "active";
      statusLabel = "Aktif";
      statusHint = `Akses aktif sampai ${params.lastDueDate}`;
      return { statusKey, statusLabel, statusHint };
    }
  }

  if (params.paymentCount > 0 || Boolean(params.lastPaymentDate)) {
    statusKey = "belum";
    statusLabel = "Belum";
    statusHint = params.lastPaymentDate
      ? `Terakhir bayar ${params.lastPaymentDate}, namun belum ada periode aktif`
      : "Belum ada pembayaran aktif";

    return { statusKey, statusLabel, statusHint };
  }

  return { statusKey, statusLabel, statusHint };
}

export function buildStudentHistorySummary(params: {
  studentId: string;
  studentName?: string;
  attendanceLogs?: GenericAttendanceLog[];
  tahfizhLogs?: GenericTahfizhLog[];
  murajaahLogs?: GenericMurajaahLog[];
  invoices?: GenericInvoice[];
  payments?: GenericPayment[];
}): StudentHistorySummary {
  const attendanceLogs = (params.attendanceLogs || []).filter((item) =>
    matchByStudent({
      targetStudentId: params.studentId,
      targetStudentName: params.studentName,
      rowStudentId: item.studentId,
      rowStudentName: item.studentName,
    })
  );

  const tahfizhLogs = (params.tahfizhLogs || []).filter((item) =>
    matchByStudent({
      targetStudentId: params.studentId,
      targetStudentName: params.studentName,
      rowStudentId: item.studentId,
      rowStudentName: item.studentName,
    })
  );

  const murajaahLogs = (params.murajaahLogs || []).filter((item) =>
    matchByStudent({
      targetStudentId: params.studentId,
      targetStudentName: params.studentName,
      rowStudentId: item.studentId,
      rowStudentName: item.studentName,
    })
  );

  const invoices = (params.invoices || []).filter((item) =>
    matchByStudent({
      targetStudentId: params.studentId,
      targetStudentName: params.studentName,
      rowStudentId: item.studentId,
      rowStudentName: item.studentName,
    })
  );

  const payments = (params.payments || []).filter((item) =>
    matchByStudent({
      targetStudentId: params.studentId,
      targetStudentName: params.studentName,
      rowStudentId: item.studentId,
      rowStudentName: item.studentName,
    })
  );

  const attendedCount = attendanceLogs.filter((item) =>
    isAttendancePresent(item.status)
  ).length;

  const noShowCount = attendanceLogs.filter((item) =>
    isAttendanceNoShow(item.status)
  ).length;

  const presentNoSetoranCount = attendanceLogs.filter((item) =>
    isPresentNoSetoran(item.learningStatus)
  ).length;

  const attendanceRate =
    attendanceLogs.length > 0
      ? Math.round((attendedCount / attendanceLogs.length) * 100)
      : 0;

  const latestTahfizh = tahfizhLogs.length
    ? [...tahfizhLogs].sort((a, b) =>
        String(a.date || "").localeCompare(String(b.date || ""), "id")
      )[tahfizhLogs.length - 1]
    : undefined;

  const totalPagesTracked = murajaahLogs.reduce((acc, item) => {
    const single = Number(item.page || 0);
    const from = Number(item.pageFrom || 0);
    const to = Number(item.pageTo || 0);

    if (single > 0) {
      return acc + 1;
    }

    if (from > 0 && to >= from) {
      return acc + (to - from + 1);
    }

    return acc;
  }, 0);

  const totalMinutes = murajaahLogs.reduce(
    (acc, item) => acc + Number(item.durationMinutes || 0),
    0
  );

  const paidInvoices = invoices.filter((item) => isPaidStatus(item.status)).length;
  const overdueInvoices = invoices.filter((item) =>
    isOverdueStatus(item.status)
  ).length;
  const unpaidInvoices = invoices.filter((item) =>
    isUnpaidStatus(item.status)
  ).length;

  const lastPaymentDate = pickLastDate(payments.map((item) => item.paymentDate || ""));
  const lastDueDate = pickLastDate(invoices.map((item) => item.dueDate || ""));
  const resolvedBillingStatus = resolveBillingStatus({
    overdueInvoices,
    unpaidInvoices,
    paymentCount: payments.length,
    lastPaymentDate,
    lastDueDate,
  });

  return {
    attendance: {
      totalLogs: attendanceLogs.length,
      attendedCount,
      noShowCount,
      presentNoSetoranCount,
      lastSessionDate: pickLastDate(
        attendanceLogs.map((item) => item.sessionDate || "")
      ),
      attendanceRate,
    },
    tahfizh: {
      totalLogs: tahfizhLogs.length,
      lastSetoranDate: pickLastDate(tahfizhLogs.map((item) => item.date || "")),
      latestSurah: latestTahfizh?.surah || "",
      latestRange:
        latestTahfizh?.surah && (latestTahfizh?.ayahFrom || latestTahfizh?.ayahTo)
          ? `${latestTahfizh.surah} ${latestTahfizh.ayahFrom || ""}–${latestTahfizh.ayahTo || ""}`.trim()
          : "",
      averageQuality: averageQuality(
        tahfizhLogs.map((item) => item.quality || "").filter(Boolean)
      ),
    },
    murajaah: {
      totalLogs: murajaahLogs.length,
      lastMurajaahDate: pickLastDate(
        murajaahLogs.map((item) => item.date || "")
      ),
      totalPagesTracked,
      totalMinutes,
      averageQuality: averageQuality(
        murajaahLogs.map((item) => item.quality || "").filter(Boolean)
      ),
    },
    billing: {
      totalInvoices: invoices.length,
      paidInvoices,
      unpaidInvoices,
      overdueInvoices,
      paymentCount: payments.length,
      lastPaymentDate,
      lastDueDate,
      statusKey: resolvedBillingStatus.statusKey,
      statusLabel: resolvedBillingStatus.statusLabel,
      statusHint: resolvedBillingStatus.statusHint,
    },
  };
}