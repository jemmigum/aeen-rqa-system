import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import {
  listActiveTeachers,
  replaceStudentScheduleAssignments,
} from "@/lib/modules/students/student-schedule-repository";
import type { SaveStudentSchedulePayload } from "@/types/student-schedule";

type ScheduleProgram = SaveStudentSchedulePayload["program"];

type ParsedExcelRow = {
  studentId: string;
  excelStudentName: string;
  excelPhone: string;
  excelGender: string;
  programRaw: string;
  program: ScheduleProgram | null;
  time: string;
  teacherName: string;
  days: string[];
};

type PreviewSlot = {
  slotIndex: number;
  day: string;
  time: string;
  teacherId: string;
  teacherName: string;
};

type PreviewItem = {
  studentId: string;
  excelStudentName: string;
  firestoreStudentName: string;
  excelProgram: string;
  firestoreProgram: string;
  teacherName: string;
  teacherId: string;
  slotCount: number;
  slots: PreviewSlot[];
  status: "valid" | "warning" | "error";
  notes: string[];
};

function clean(value: unknown) {
  return String(value || "").trim();
}

function normalizeTimeValue(value: unknown) {
  const raw = clean(value)
    .replace(":", ".")
    .replace(/\s+/g, "");

  if (!raw) return "";

  const match = raw.match(/^(\d{1,2})\.(\d{1,2})$/);
  if (!match) return raw;

  const hour = String(Number(match[1]));
  const minute = String(Number(match[2])).padStart(2, "0");
  return `${hour}.${minute}`;
}

function normalizeTeacherKey(value: unknown) {
  return clean(value)
    .toLowerCase()
    .replace(/^(ustadzah|ustadz|ust\.?|ustazah|ustaz)\s+/i, "")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeSingleDay(value: unknown) {
  const text = clean(value)
    .toLowerCase()
    .replace(/[.'`]/g, "")
    .replace(/\s+/g, " ");

  const map: Record<string, string> = {
    senin: "Senin",
    senen: "Senin",
    selasa: "Selasa",
    salasa: "Selasa",
    rabu: "Rabu",
    kamis: "Kamis",
    kemis: "Kamis",
    jumat: "Jumat",
    "jum at": "Jumat",
    "jumat ": "Jumat",
    "jum'at": "Jumat",
    sabtu: "Sabtu",
    minggu: "Minggu",
    ahad: "Minggu",
  };

  return map[text] || "";
}

function normalizeDaysFromValue(value: unknown) {
  const raw = clean(value);
  if (!raw) return [];

  return raw
    .split(/[,\n;/]+/g)
    .map((part) => normalizeSingleDay(part))
    .filter(Boolean);
}

function normalizeProgramText(value: unknown) {
  return clean(value).toUpperCase();
}

function parseProgram(value: unknown): ScheduleProgram | null {
  const normalized = normalizeProgramText(value);

  const allowed = new Set([
    "RQA",
    "OSHA",
    "TNO",
    "LITE",
    "RQFT",
    "PRIVAT",
    "PRIVATE",
  ]);

  if (!allowed.has(normalized)) {
    return null;
  }

  return normalized as ScheduleProgram;
}

function getTeacherPriorityScore(teacher: {
  id: string;
  teacherId?: string;
  teacherUserId?: string;
}) {
  const id = clean(teacher.id);
  if (id.startsWith("teacher-")) return 100;
  if (/^TCH-\d+$/i.test(id)) return 10;
  return 1;
}

function buildTeacherLookup(
  teachers: Array<{
    id: string;
    teacherId?: string;
    teacherName: string;
    teacherCode?: string;
    teacherUserId?: string;
  }>
) {
  const lookup = new Map<
    string,
    {
      id: string;
      teacherId?: string;
      teacherName: string;
      teacherCode?: string;
      teacherUserId?: string;
    }
  >();

  const sortedTeachers = [...teachers].sort(
    (a, b) => getTeacherPriorityScore(b) - getTeacherPriorityScore(a)
  );

  sortedTeachers.forEach((teacher) => {
    const resolvedTeacherId =
      clean(teacher.teacherId) || clean(teacher.id);

    const keys = [
      normalizeTeacherKey(teacher.teacherName),
      normalizeTeacherKey(teacher.teacherCode),
      normalizeTeacherKey(resolvedTeacherId.replace(/^teacher-/, "")),
      normalizeTeacherKey(clean(teacher.teacherUserId)),
      normalizeTeacherKey(clean(teacher.id)),
    ].filter(Boolean);

    keys.forEach((key) => {
      if (!lookup.has(key)) {
        lookup.set(key, teacher);
      }
    });
  });

  return lookup;
}

async function resolveStudentByIdentifier(studentId: string, tenantId: string) {
  const studentsRef = getServerCollectionRef("students", tenantId);
  if (!studentsRef) {
    throw new Error("Collection students tidak ditemukan.");
  }

  const cleanedStudentId = clean(studentId);
  if (!cleanedStudentId) return null;

  const [byIdSnap, byLegacySnap] = await Promise.all([
    studentsRef.where("id", "==", cleanedStudentId).limit(1).get(),
    studentsRef.where("legacyId", "==", cleanedStudentId).limit(1).get(),
  ]);

  const docSnap = byIdSnap.docs[0] || byLegacySnap.docs[0] || null;
  if (!docSnap) return null;

  const data = (docSnap.data() || {}) as Record<string, unknown>;
  return {
    docId: docSnap.id,
    studentId: clean(data.id || data.legacyId || docSnap.id),
    fullName: clean(data.fullName),
    programText: normalizeProgramText(data.program),
  };
}

async function overwriteStudentFromExcel(params: {
  tenantId: string;
  studentId: string;
  fullName: string;
  phone: string;
  gender: string;
  programRaw: string;
  teacherName: string;
  time: string;
  days: string[];
}) {
  const studentsRef = getServerCollectionRef("students", params.tenantId);
  if (!studentsRef) {
    throw new Error("Collection students tidak ditemukan.");
  }

  const [byIdSnap, byLegacySnap] = await Promise.all([
    studentsRef.where("id", "==", params.studentId).limit(1).get(),
    studentsRef.where("legacyId", "==", params.studentId).limit(1).get(),
  ]);

  const docSnap = byIdSnap.docs[0] || byLegacySnap.docs[0] || null;
  if (!docSnap) {
    throw new Error(`Student ${params.studentId} tidak ditemukan saat overwrite data.`);
  }

  const preferredDay = params.days[0] || "";

  await docSnap.ref.set(
    {
      id: params.studentId,
      legacyId: params.studentId,
      fullName: params.fullName,
      phone: params.phone,
      whatsappNumber: params.phone,
      noWhatsapp: params.phone,
      gender: params.gender,
      program: params.programRaw,
      preferredDay,
      preferredTime: params.time,
      teacher: params.teacherName,
      updatedAt: new Date().toISOString(),
      updatedBy: "admin-import-schedule",
    },
    { merge: true }
  );
}

function getWorkbookFromBuffer(buffer: Buffer) {
  return XLSX.read(buffer, { type: "buffer", cellDates: false });
}

function getWorkbookRows(workbook: XLSX.WorkBook, sheetName?: string) {
  const targetName = clean(sheetName) || workbook.SheetNames[0];

  if (!targetName || !workbook.Sheets[targetName]) {
    throw new Error(`Sheet "${sheetName}" tidak ditemukan.`);
  }

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[targetName],
    {
      defval: "",
      raw: false,
    }
  );

  return {
    sheetName: targetName,
    rows,
  };
}

function listWorkbookSheets(workbook: XLSX.WorkBook) {
  return workbook.SheetNames || [];
}

function isUploadReadyFormat(rows: Record<string, unknown>[]) {
  const first = rows[0] || {};
  const keys = Object.keys(first);
  return (
    keys.includes("studentId") &&
    keys.includes("studentName") &&
    keys.includes("program") &&
    keys.includes("day") &&
    keys.includes("time") &&
    keys.includes("teacherName")
  );
}

function parseLegacyRows(rows: Record<string, unknown>[]) {
  const result: ParsedExcelRow[] = [];

  rows.forEach((row) => {
    const studentId = clean(row["studentId"]);
    const excelStudentName = clean(row["Nama Lengkap"] || row["studentName"]);
    const excelPhone = clean(row["NoWhatsapp"] || row["phone"]);
    const excelGender = clean(row["Gender"] || row["gender"]);
    const programRaw = normalizeProgramText(row["Program"] || row["program"]);
    const program = parseProgram(row["Program"] || row["program"]);
    const time = normalizeTimeValue(row["Jam"] || row["time"]);
    const teacherName = clean(row["Guru"] || row["teacherName"]);

    const days = [
      ...normalizeDaysFromValue(row["Slot 1"]),
      ...normalizeDaysFromValue(row["Slot 2"]),
      ...normalizeDaysFromValue(row["Slot 3"]),
      ...normalizeDaysFromValue(row["Slot 4"]),
      ...normalizeDaysFromValue(row["Slot 5"]),
      ...normalizeDaysFromValue(row["Slot 6"]),
      ...normalizeDaysFromValue(row["Hari KBM"]),
      ...normalizeDaysFromValue(row["hari"]),
      ...normalizeDaysFromValue(row["day"]),
    ];

    if (
      !studentId &&
      !excelStudentName &&
      !programRaw &&
      !time &&
      !teacherName &&
      !excelPhone &&
      !excelGender
    ) {
      return;
    }

    result.push({
      studentId,
      excelStudentName,
      excelPhone,
      excelGender,
      programRaw,
      program,
      time,
      teacherName,
      days: Array.from(new Set(days)),
    });
  });

  return result;
}

function parseUploadReadyRows(rows: Record<string, unknown>[]) {
  const grouped = new Map<string, ParsedExcelRow>();

  rows.forEach((row) => {
    const studentId = clean(row["studentId"]);
    const excelStudentName = clean(row["studentName"]);
    const excelPhone = clean(row["phone"]);
    const excelGender = clean(row["gender"]);
    const programRaw = normalizeProgramText(row["program"]);
    const program = parseProgram(row["program"]);
    const time = normalizeTimeValue(row["time"]);
    const teacherName = clean(row["teacherName"]);
    const days = normalizeDaysFromValue(row["day"]);

    if (
      !studentId &&
      !excelStudentName &&
      !programRaw &&
      !time &&
      !teacherName &&
      !excelPhone &&
      !excelGender
    ) {
      return;
    }

    const key = `${studentId}|${programRaw}|${time}|${teacherName}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        studentId,
        excelStudentName,
        excelPhone,
        excelGender,
        programRaw,
        program,
        time,
        teacherName,
        days,
      });
      return;
    }

    const existing = grouped.get(key)!;
    days.forEach((day) => {
      if (day && !existing.days.includes(day)) {
        existing.days.push(day);
      }
    });
  });

  return Array.from(grouped.values()).map((item) => ({
    ...item,
    days: Array.from(new Set(item.days)),
  }));
}

function parseExcelRows(rows: Record<string, unknown>[]) {
  if (isUploadReadyFormat(rows)) {
    return parseUploadReadyRows(rows);
  }

  return parseLegacyRows(rows);
}

async function buildPreviewItems(
  parsedRows: ParsedExcelRow[],
  tenantId: string
): Promise<PreviewItem[]> {
  const teachers = await listActiveTeachers(tenantId);
  const teacherLookup = buildTeacherLookup(teachers);

  const items: PreviewItem[] = [];

  for (const row of parsedRows) {
    const notes: string[] = [];
    let status: PreviewItem["status"] = "valid";

    const firestoreStudent = row.studentId
      ? await resolveStudentByIdentifier(row.studentId, tenantId)
      : null;

    if (!row.studentId) {
      status = "error";
      notes.push("Student ID kosong.");
    }

    if (!firestoreStudent) {
      status = "error";
      notes.push("Student ID tidak ditemukan di Firestore.");
    }

    if (!row.teacherName) {
      status = "error";
      notes.push("Nama guru kosong.");
    }

    if (!row.programRaw) {
      status = "error";
      notes.push("Program kosong.");
    } else if (!row.program) {
      status = "error";
      notes.push(`Program "${row.programRaw}" tidak dikenal.`);
    }

    if (!row.time) {
      status = "error";
      notes.push("Jam kosong.");
    }

    if (!row.days.length) {
      status = "error";
      notes.push("Tidak ada slot hari yang valid.");
    }

    const matchedTeacher = teacherLookup.get(normalizeTeacherKey(row.teacherName));

    if (!matchedTeacher) {
      status = "error";
      notes.push(`Guru "${row.teacherName}" tidak ditemukan di master guru.`);
    }

    if (
      matchedTeacher &&
      !clean(matchedTeacher.id).startsWith("teacher-") &&
      clean(matchedTeacher.teacherId).startsWith("teacher-")
    ) {
      if (status !== "error") {
        status = "warning";
      }
      notes.push(
        `Guru ditemukan lewat doc non-operasional (${matchedTeacher.id}), tetapi sistem akan memakai teacherId operasional "${matchedTeacher.teacherId}".`
      );
    }

    if (
      firestoreStudent &&
      row.excelStudentName &&
      clean(firestoreStudent.fullName).toLowerCase() !==
        clean(row.excelStudentName).toLowerCase()
    ) {
      if (status !== "error") {
        status = "warning";
      }
      notes.push(
        `Nama berbeda. Website: "${firestoreStudent.fullName}" • Excel: "${row.excelStudentName}". Saat commit, data Excel akan menimpa data website.`
      );
    }

    if (
      firestoreStudent &&
      row.programRaw &&
      firestoreStudent.programText &&
      firestoreStudent.programText !== row.programRaw
    ) {
      if (status !== "error") {
        status = "warning";
      }
      notes.push(
        `Program berbeda. Website: "${firestoreStudent.programText}" • Excel: "${row.programRaw}". Saat commit, data Excel akan menimpa data website.`
      );
    }

    const resolvedTeacherId = matchedTeacher
      ? clean(matchedTeacher.teacherId) || clean(matchedTeacher.id)
      : "";

    const slots: PreviewSlot[] =
      status === "error" || !matchedTeacher
        ? []
        : row.days.map((day, index) => ({
            slotIndex: index + 1,
            day,
            time: row.time,
            teacherId: resolvedTeacherId,
            teacherName: matchedTeacher.teacherName,
          }));

    items.push({
      studentId: row.studentId,
      excelStudentName: row.excelStudentName,
      firestoreStudentName: firestoreStudent?.fullName || "",
      excelProgram: row.programRaw,
      firestoreProgram: firestoreStudent?.programText || "",
      teacherName: matchedTeacher?.teacherName || row.teacherName,
      teacherId: resolvedTeacherId,
      slotCount: slots.length,
      slots,
      status,
      notes,
    });
  }

  return items;
}

function buildSummary(items: PreviewItem[]) {
  const totalRows = items.length;
  const validRows = items.filter((item) => item.status === "valid").length;
  const warningRows = items.filter((item) => item.status === "warning").length;
  const errorRows = items.filter((item) => item.status === "error").length;

  return {
    totalRows,
    validRows,
    warningRows,
    errorRows,
  };
}

export async function POST(request: NextRequest) {
  try {
    if (!isAdminConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          message: "Firestore admin belum terkonfigurasi.",
        },
        { status: 500 }
      );
    }

    const actionFromQuery = clean(request.nextUrl.searchParams.get("action"));
    const formData = await request.formData();
    const action = actionFromQuery || clean(formData.get("action")) || "preview";
    const file = formData.get("file");
    const sheetName = clean(formData.get("sheetName"));

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          ok: false,
          message: "File Excel tidak ditemukan.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = getWorkbookFromBuffer(buffer);

    if (action === "sheets") {
      return NextResponse.json({
        ok: true,
        sheets: listWorkbookSheets(workbook),
      });
    }

    if (!sheetName) {
      return NextResponse.json(
        {
          ok: false,
          message: "Pilih sheet yang ingin dipakai.",
        },
        { status: 400 }
      );
    }

    const workbookData = getWorkbookRows(workbook, sheetName);
    const parsedRows = parseExcelRows(workbookData.rows);
    const items = await buildPreviewItems(parsedRows, DEFAULT_TENANT_ID);
    const summary = buildSummary(items);

    if (action !== "commit") {
      return NextResponse.json({
        ok: true,
        message: `Preview jadwal berhasil dibuat dari sheet ${workbookData.sheetName}.`,
        selectedSheet: workbookData.sheetName,
        summary,
        items,
      });
    }

    if (summary.errorRows > 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Masih ada error pada preview. Perbaiki dulu sebelum commit.",
          selectedSheet: workbookData.sheetName,
          summary,
          items,
        },
        { status: 400 }
      );
    }

    let committedRows = 0;

    for (let index = 0; index < parsedRows.length; index += 1) {
      const row = parsedRows[index];
      const item = items[index];
      const parsedProgram = row.program;

      if (!row.studentId) {
        throw new Error("Ada studentId kosong saat commit.");
      }

      if (!parsedProgram) {
        throw new Error(`Program untuk ${row.studentId} tidak valid.`);
      }

      await overwriteStudentFromExcel({
        tenantId: DEFAULT_TENANT_ID,
        studentId: row.studentId,
        fullName: row.excelStudentName,
        phone: row.excelPhone,
        gender: row.excelGender,
        programRaw: row.programRaw,
        teacherName: item.teacherName,
        time: row.time,
        days: row.days,
      });

      await replaceStudentScheduleAssignments(
        {
          studentId: row.studentId,
          studentName: row.excelStudentName,
          program: parsedProgram,
          updatedBy: "admin-import-schedule",
          slots: item.slots.map((slot) => ({
            slotIndex: slot.slotIndex,
            day: slot.day,
            time: slot.time,
            teacherId: slot.teacherId,
          })),
        },
        DEFAULT_TENANT_ID
      );

      committedRows += 1;
    }

    return NextResponse.json({
      ok: true,
      message: `Import jadwal berhasil. ${committedRows} siswa diperbarui dari sheet ${workbookData.sheetName}.`,
      selectedSheet: workbookData.sheetName,
      summary: {
        ...summary,
        committedRows,
      },
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal import jadwal.",
      },
      { status: 500 }
    );
  }
}