import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import {
  getStudentById,
  listStudents,
  upsertStudent,
} from "@/lib/modules/students/student-repository";
import type { StudentRecord } from "@/types/student";

type UnknownRecord = Record<string, unknown>;

type ImportRowStatus = "valid" | "review" | "failed";
type ImportAction = "preview" | "commit";
type BillingPeriod = "monthly" | "quarterly" | "semester" | "yearly";
type PaymentStatus = "paid" | "pending_review" | "rejected";

type PreviewRow = {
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

type PreviewSummary = {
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

type CommitBody = {
  action: "commit";
  fileName?: string;
  actorName?: string;
  rows?: PreviewRow[];
  options?: {
    importReviewRows?: boolean;
    rebuildBillingSnapshots?: boolean;
  };
};

type StudentLite = {
  id: string;
  fullName?: string;
  program?: string;
};

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" ? (value as UnknownRecord) : {};
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  const raw = asString(value).replace(/[^\d.-]/g, "");
  if (!raw) return fallback;

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeKey(value: string) {
  return String(value || "").trim().toLowerCase();
}

function normalizeHeaderKey(value: string) {
  return normalizeKey(value).replace(/\s+/g, "").replace(/[_-]/g, "");
}

function normalizeDateInput(value: unknown): string {
  const raw = asString(value);
  if (!raw) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) {
    const [dd, mm, yyyy] = raw.split("/");
    return `${yyyy}-${mm}-${dd}`;
  }

  if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) {
    const [dd, mm, yyyy] = raw.split("-");
    return `${yyyy}-${mm}-${dd}`;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toISOString().slice(0, 10);
}

function isValidDateOnly(value: string) {
  if (!value) return false;
  const parsed = new Date(`${value}T00:00:00`);
  return !Number.isNaN(parsed.getTime());
}

function addBonusDays(baseDate: string, bonusDays: number) {
  if (!isValidDateOnly(baseDate)) return "";

  const date = new Date(`${baseDate}T00:00:00`);
  date.setDate(date.getDate() + Number(bonusDays || 0));
  return date.toISOString().slice(0, 10);
}

function normalizeBillingPeriod(value: unknown): BillingPeriod | "" {
  const raw = normalizeKey(asString(value));

  if (!raw) return "";
  if (raw === "bulanan" || raw === "monthly" || raw === "month") return "monthly";
  if (raw === "3bulanan" || raw === "3 bulanan" || raw === "quarterly" || raw === "quarter") {
    return "quarterly";
  }
  if (raw === "semester" || raw === "6bulanan" || raw === "6 bulanan") return "semester";
  if (raw === "tahunan" || raw === "yearly" || raw === "annual") return "yearly";

  return "";
}

function normalizePaymentStatus(value: unknown): PaymentStatus | "" {
  const raw = normalizeKey(asString(value));

  if (!raw) return "";
  if (raw === "paid" || raw === "lunas") return "paid";
  if (raw === "pendingreview" || raw === "pending review" || raw === "pending_review") {
    return "pending_review";
  }
  if (raw === "rejected" || raw === "ditolak") return "rejected";

  return "";
}

function getCellValue(row: UnknownRecord, aliases: string[]) {
  const entries = Object.entries(row);

  for (const alias of aliases) {
    const target = normalizeHeaderKey(alias);
    const found = entries.find(([key]) => normalizeHeaderKey(key) === target);
    if (found) return found[1];
  }

  return "";
}

function computeBillingState(accessEndAt: string): {
  currentStatus: StudentRecord["billing"]["currentStatus"];
  billingStatusLabel: "Aktif" | "Hampir Habis" | "Expired" | "Belum";
} {
  if (!isValidDateOnly(accessEndAt)) {
    return {
      currentStatus: "Unknown",
      billingStatusLabel: "Belum",
    };
  }

  const today = new Date();
  const current = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const target = new Date(`${accessEndAt}T00:00:00`);
  const diff = Math.ceil((target.getTime() - current.getTime()) / (1000 * 60 * 60 * 24));

  if (diff < 0) {
    return {
      currentStatus: "Overdue",
      billingStatusLabel: "Expired",
    };
  }

  if (diff <= 7) {
    return {
      currentStatus: "Upcoming",
      billingStatusLabel: "Hampir Habis",
    };
  }

  return {
    currentStatus: "Paid",
    billingStatusLabel: "Aktif",
  };
}

function toSheetRows(sheet: unknown): UnknownRecord[] {
  const rows = Array.isArray(sheet) ? sheet : [];
  return rows
    .map((item) => asRecord(item))
    .filter((item) => Object.keys(item).length > 0);
}

async function buildPreviewRowsFromSheet(rows: UnknownRecord[]) {
  const students = await listStudents(DEFAULT_TENANT_ID);
  const studentMap = new Map<string, StudentLite>(
    students.map((student) => [
      normalizeKey(student.id),
      {
        id: student.id,
        fullName: student.fullName,
        program: student.program,
      },
    ]),
  );

  const previewRows: PreviewRow[] = [];
  let matchedStudents = 0;
  let missingStudentId = 0;
  let invalidDates = 0;
  let invalidRequired = 0;
  let invalidAmount = 0;

  rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const studentId = asString(getCellValue(row, ["studentId", "student_id", "idSiswa"]));
    const excelName = asString(getCellValue(row, ["namaSiswa", "nama", "fullName", "studentName"]));
    const excelProgram = asString(getCellValue(row, ["program"]));
    const billingPeriod = normalizeBillingPeriod(
      getCellValue(row, ["jenisBayar", "billingPeriod", "jenis_bayar"]),
    );
    const paymentStatus = normalizePaymentStatus(getCellValue(row, ["status"]));
    const paymentDate = normalizeDateInput(
      getCellValue(row, ["tanggalBayar", "paymentDate", "tanggal_bayar"]),
    );
    const periodStart = normalizeDateInput(
      getCellValue(row, ["periodeAwal", "periodStart", "periode_awal"]),
    );
    const periodEnd = normalizeDateInput(
      getCellValue(row, ["periodeAkhir", "periodEnd", "periode_akhir"]),
    );
    const bonusDays = asNumber(getCellValue(row, ["bonusHari", "bonusDays", "bonus_hari"]), 0);

    const explicitAccessEnd = normalizeDateInput(
      getCellValue(row, ["masaAktifAkhir", "accessEndAt", "masa_aktif_akhir"]),
    );

    const bank = asString(getCellValue(row, ["bank"]));
    const paymentMethod = asString(
      getCellValue(row, ["metodeBayar", "paymentMethod", "metode_bayar"]),
    );
    const note = asString(getCellValue(row, ["catatan", "note"]));

    const amountRaw = getCellValue(row, [
      "nominalBayar",
      "amount",
      "nominal",
      "nominal_bayar",
    ]);
    const amountText = asString(amountRaw);
    const amount = amountText === "" ? 0 : asNumber(amountRaw, Number.NaN);

    const accessEndAt = explicitAccessEnd || addBonusDays(periodEnd, bonusDays);
    const systemStudent = studentMap.get(normalizeKey(studentId));

    const messages: string[] = [];
    let status: ImportRowStatus = "valid";

    if (!studentId) {
      status = "failed";
      invalidRequired += 1;
      messages.push("Student ID wajib diisi.");
    }

    if (studentId && !systemStudent) {
      status = "failed";
      missingStudentId += 1;
      messages.push("Student ID tidak ditemukan di data siswa.");
    }

    if (!billingPeriod) {
      status = "failed";
      invalidRequired += 1;
      messages.push("Jenis bayar wajib diisi dan harus valid.");
    }

    if (!paymentStatus) {
      status = "failed";
      invalidRequired += 1;
      messages.push("Status wajib diisi dan harus valid.");
    }

    if (!paymentDate || !isValidDateOnly(paymentDate)) {
      status = "failed";
      invalidDates += 1;
      messages.push("Tanggal bayar tidak valid.");
    }

    if (!periodStart || !isValidDateOnly(periodStart)) {
      status = "failed";
      invalidDates += 1;
      messages.push("Periode awal tidak valid.");
    }

    if (!periodEnd || !isValidDateOnly(periodEnd)) {
      status = "failed";
      invalidDates += 1;
      messages.push("Periode akhir tidak valid.");
    }

    if (amountText !== "" && !Number.isFinite(amount)) {
      status = "failed";
      invalidAmount += 1;
      messages.push("Nominal bayar harus berupa angka.");
    }

    if (
      status !== "failed" &&
      systemStudent &&
      excelName &&
      normalizeKey(excelName) !== normalizeKey(systemStudent.fullName || "")
    ) {
      status = "review";
      messages.push("Nama siswa di Excel berbeda dengan data sistem.");
    }

    if (
      status !== "failed" &&
      systemStudent &&
      excelProgram &&
      normalizeKey(excelProgram) !== normalizeKey(systemStudent.program || "")
    ) {
      status = "review";
      messages.push("Program di Excel berbeda dengan data sistem.");
    }

    if (systemStudent) {
      matchedStudents += 1;
    }

    previewRows.push({
      rowNumber,
      status,
      studentId,
      excelName,
      systemName: systemStudent?.fullName || "",
      excelProgram,
      systemProgram: systemStudent?.program || "",
      billingPeriod,
      paymentStatus,
      paymentDate,
      periodStart,
      periodEnd,
      bonusDays,
      accessEndAt,
      amount: Number.isFinite(amount) ? amount : 0,
      bank,
      paymentMethod,
      note,
      messages,
    });
  });

  const summary: PreviewSummary = {
    totalRows: previewRows.length,
    validRows: previewRows.filter((row) => row.status === "valid").length,
    reviewRows: previewRows.filter((row) => row.status === "review").length,
    failedRows: previewRows.filter((row) => row.status === "failed").length,
    matchedStudents,
    missingStudentId,
    invalidDates,
    invalidRequired,
    invalidAmount,
  };

  return { rows: previewRows, summary };
}

async function handlePreview(formData: FormData) {
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      {
        ok: false,
        message: "File Excel wajib diupload.",
      },
      { status: 400 },
    );
  }

  const fileName = file.name || "payments-import.xlsx";
  const lowerName = fileName.toLowerCase();

  if (!lowerName.endsWith(".xlsx") && !lowerName.endsWith(".xls")) {
    return NextResponse.json(
      {
        ok: false,
        message: "Format file harus .xlsx atau .xls",
      },
      { status: 400 },
    );
  }

  let XLSX: typeof import("xlsx");
  try {
    XLSX = await import("xlsx");
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: "Package 'xlsx' belum terpasang. Jalankan: npm install xlsx",
      },
      { status: 500 },
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(Buffer.from(arrayBuffer), {
    type: "buffer",
    cellDates: false,
  });

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return NextResponse.json(
      {
        ok: false,
        message: "Sheet Excel tidak ditemukan.",
      },
      { status: 400 },
    );
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json(worksheet, {
    defval: "",
    raw: false,
  }) as UnknownRecord[];

  const sheetRows = toSheetRows(rawRows);
  if (!sheetRows.length) {
    return NextResponse.json(
      {
        ok: false,
        message: "Isi sheet kosong.",
      },
      { status: 400 },
    );
  }

  const preview = await buildPreviewRowsFromSheet(sheetRows);

  return NextResponse.json({
    ok: true,
    action: "preview",
    fileName,
    sheetName: firstSheetName,
    summary: preview.summary,
    rows: preview.rows,
  });
}

async function savePaymentDoc(params: {
  importBatchId: string;
  fileName: string;
  actorName: string;
  row: PreviewRow;
}) {
  const paymentsRef = getServerCollectionRef("payments", DEFAULT_TENANT_ID);
  if (!paymentsRef) {
    throw new Error("Collection payments tidak bisa diakses.");
  }

  const now = new Date().toISOString();
  const paymentId = randomUUID();

  await paymentsRef.doc(paymentId).set({
    id: paymentId,
    studentId: params.row.studentId,
    fullName: params.row.systemName || params.row.excelName,
    program: params.row.systemProgram || params.row.excelProgram,
    billingPeriod: params.row.billingPeriod,
    amount: params.row.amount,
    paymentDate: params.row.paymentDate,
    periodStart: params.row.periodStart,
    periodEnd: params.row.periodEnd,
    bonusDays: params.row.bonusDays,
    accessEndAt: params.row.accessEndAt,
    bank: params.row.bank,
    paymentMethod: params.row.paymentMethod,
    proofUrl: "",
    note: params.row.note,
    status: params.row.paymentStatus,
    source: {
      actorName: params.actorName,
      channel: "excel_import",
      importBatchId: params.importBatchId,
      fileName: params.fileName,
      rowNumber: params.row.rowNumber,
    },
    createdAt: now,
    updatedAt: now,
  });

  return paymentId;
}

async function rebuildStudentBillingFromPayments(studentId: string) {
  const student = await getStudentById(studentId, DEFAULT_TENANT_ID);
  if (!student) return;

  const paymentsRef = getServerCollectionRef("payments", DEFAULT_TENANT_ID);
  if (!paymentsRef) {
    throw new Error("Collection payments tidak bisa diakses.");
  }

  const snapshot = await paymentsRef.where("studentId", "==", studentId).limit(500).get();
  const docs = snapshot.docs.map((doc) => asRecord(doc.data()));

  const validPayments = docs
    .filter((item) => normalizeKey(asString(item.status)) === "paid")
    .map((item) => ({
      paymentDate: normalizeDateInput(item.paymentDate),
      accessEndAt: normalizeDateInput(item.accessEndAt),
      periodEnd: normalizeDateInput(item.periodEnd),
    }))
    .filter((item) => item.paymentDate || item.accessEndAt || item.periodEnd);

  if (!validPayments.length) {
    return;
  }

  validPayments.sort((a, b) => {
    const aAccess = new Date(`${a.accessEndAt || a.periodEnd || a.paymentDate}T00:00:00`).getTime();
    const bAccess = new Date(`${b.accessEndAt || b.periodEnd || b.paymentDate}T00:00:00`).getTime();
    return bAccess - aAccess;
  });

  const latest = validPayments[0];
  const nextDueDate = latest.accessEndAt || latest.periodEnd || "";
  const billingState = computeBillingState(nextDueDate);

  const payload: StudentRecord & Record<string, unknown> = {
    ...student,
    paymentDate: latest.paymentDate || student.paymentDate || "",
    initialPaymentStatus: "Paid",
    billing: {
      ...student.billing,
      currentStatus: billingState.currentStatus,
      nextDueDate,
      monthlyFee: student.billing?.monthlyFee || "",
    },
    updatedAt: new Date().toISOString(),
    billingStatus: billingState.billingStatusLabel,
  };

  await upsertStudent(payload as StudentRecord, DEFAULT_TENANT_ID);
}

async function handleCommit(body: CommitBody) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        message: "Import commit hanya bisa saat Firestore aktif.",
      },
      { status: 400 },
    );
  }

  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (!rows.length) {
    return NextResponse.json(
      {
        ok: false,
        message: "Rows commit tidak ditemukan.",
      },
      { status: 400 },
    );
  }

  const importReviewRows = Boolean(body.options?.importReviewRows);
  const rebuildBillingSnapshots =
    body.options?.rebuildBillingSnapshots !== false;
  const actorName = asString(body.actorName, "admin-payments-import");
  const fileName = asString(body.fileName, "payments-import.xlsx");
  const importBatchId = randomUUID();

  const allowedRows = rows.filter((row) => {
    if (row.status === "valid") return true;
    if (row.status === "review") return importReviewRows;
    return false;
  });

  const skippedRows = rows.filter((row) => !allowedRows.includes(row));
  const imported: Array<{ rowNumber: number; studentId: string; paymentId: string }> = [];
  const failed: Array<{ rowNumber: number; studentId: string; message: string }> = [];
  const touchedStudents = new Set<string>();

  for (const row of allowedRows) {
    try {
      const paymentId = await savePaymentDoc({
        importBatchId,
        fileName,
        actorName,
        row,
      });

      imported.push({
        rowNumber: row.rowNumber,
        studentId: row.studentId,
        paymentId,
      });
      touchedStudents.add(row.studentId);
    } catch (error) {
      failed.push({
        rowNumber: row.rowNumber,
        studentId: row.studentId,
        message: error instanceof Error ? error.message : "Gagal simpan payment",
      });
    }
  }

  if (rebuildBillingSnapshots) {
    for (const studentId of touchedStudents) {
      try {
        await rebuildStudentBillingFromPayments(studentId);
      } catch (error) {
        failed.push({
          rowNumber: 0,
          studentId,
          message:
            error instanceof Error
              ? `Billing snapshot gagal diupdate: ${error.message}`
              : "Billing snapshot gagal diupdate",
        });
      }
    }
  }

  const importLogsRef = getServerCollectionRef("paymentImports", DEFAULT_TENANT_ID);
  if (importLogsRef) {
    await importLogsRef.doc(importBatchId).set({
      id: importBatchId,
      fileName,
      actorName,
      totalRows: rows.length,
      importedCount: imported.length,
      skippedCount: skippedRows.length,
      failedCount: failed.length,
      rebuildBillingSnapshots,
      importReviewRows,
      createdAt: new Date().toISOString(),
    });
  }

  return NextResponse.json({
    ok: true,
    action: "commit",
    importBatchId,
    summary: {
      totalRows: rows.length,
      importedRows: imported.length,
      skippedRows: skippedRows.length,
      failedRows: failed.length,
      touchedStudents: touchedStudents.size,
    },
    imported,
    skipped: skippedRows.map((row) => ({
      rowNumber: row.rowNumber,
      studentId: row.studentId,
      status: row.status,
      messages: row.messages,
    })),
    failed,
  });
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const action = asString(formData.get("action"), "preview") as ImportAction;

      if (action !== "preview") {
        return NextResponse.json(
          {
            ok: false,
            message: "Multipart form hanya mendukung action=preview.",
          },
          { status: 400 },
        );
      }

      return handlePreview(formData);
    }

    const body = (await request.json()) as CommitBody;
    const action = body?.action;

    if (action === "commit") {
      return handleCommit(body);
    }

    return NextResponse.json(
      {
        ok: false,
        message: "Action import tidak dikenali.",
      },
      { status: 400 },
    );
  } catch (error) {
    console.error("POST /api/payments/import error:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memproses import pembayaran.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}