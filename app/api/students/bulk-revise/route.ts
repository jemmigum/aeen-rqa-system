import { NextResponse, type NextRequest } from "next/server";
import { getStudentById, upsertStudent } from "@/lib/modules/students/student-repository";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";

type BulkRow = {
  studentId?: string;
  StudentID?: string;
  fullName?: string;
  "Nama Lengkap"?: string;
  phone?: string;
  NoWhatsapp?: string;
  NoWhatsApp?: string;
  whatsapp?: string;
  preferredDay?: string;
  hariKBM?: string;
  "Hari KBM"?: string;
  preferredTime?: string | number;
  jam?: string | number;
  Jam?: string | number;
  program?: string;
  Program?: string;
  className?: string;
  gender?: string;
  Gender?: string;
  parentName?: string;
  startDate?: string;
  email?: string;
  city?: string;
};

type Mode = "update_only" | "create_if_missing";

function clean(value: unknown) {
  return String(value || "").trim();
}

function normalizeStudentId(row: BulkRow) {
  return clean(row.studentId || row.StudentID).toUpperCase();
}

function normalizePhone(row: BulkRow) {
  const raw = clean(
    row.phone || row.NoWhatsapp || row.NoWhatsApp || row.whatsapp,
  );
  if (!raw) return "";

  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  return digits;
}

function excelFractionToTime(value: number) {
  const totalMinutes = Math.round(value * 24 * 60);
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}.${String(minute).padStart(2, "0")}`;
}

function normalizeTimeValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "";

  if (typeof value === "number" && Number.isFinite(value)) {
    if (value >= 0 && value < 1) {
      return excelFractionToTime(value);
    }

    const numericText = String(value);
    if (/^\d{1,2}(\.\d{1,2})?$/.test(numericText)) {
      const [h, m = "00"] = numericText.split(".");
      return `${h.padStart(2, "0")}.${m.padEnd(2, "0").slice(0, 2)}`;
    }

    return numericText;
  }

  const text = clean(value);
  if (!text) return "";

  const numeric = Number(text);
  if (!Number.isNaN(numeric) && numeric >= 0 && numeric < 1) {
    return excelFractionToTime(numeric);
  }

  if (/^\d{1,2}:\d{1,2}$/.test(text)) {
    const [h, m] = text.split(":");
    return `${h.padStart(2, "0")}.${m.padStart(2, "0")}`;
  }

  if (/^\d{1,2}\.\d{1,2}$/.test(text)) {
    const [h, m] = text.split(".");
    return `${h.padStart(2, "0")}.${m.padStart(2, "0")}`;
  }

  if (/^\d{1,2}$/.test(text)) {
    return `${text.padStart(2, "0")}.00`;
  }

  return text;
}

function normalizePreferredDay(row: BulkRow) {
  return clean(row.preferredDay || row.hariKBM || row["Hari KBM"]);
}

function normalizePreferredTime(row: BulkRow) {
  return normalizeTimeValue(row.preferredTime || row.jam || row.Jam);
}

function normalizeProgram(row: BulkRow) {
  return clean(row.program || row.Program).toUpperCase();
}

function normalizeClassName(row: BulkRow) {
  const value = clean(row.className);
  return value && !["AKHWAT", "IKHWAN"].includes(value.toUpperCase()) ? value : "";
}

function normalizeFullName(row: BulkRow) {
  return clean(row.fullName || row["Nama Lengkap"]);
}

function normalizeGender(row: BulkRow) {
  const value = clean(row.gender || row.Gender || row.className);
  const upper = value.toUpperCase();

  if (upper === "AKHWAT") return "Akhwat";
  if (upper === "IKHWAN") return "Ikhwan";
  return value;
}

function buildPatch(row: BulkRow) {
  return {
    fullName: normalizeFullName(row),
    phone: normalizePhone(row),
    preferredDay: normalizePreferredDay(row),
    preferredTime: normalizePreferredTime(row),
    program: normalizeProgram(row),
    className: normalizeClassName(row),
    gender: normalizeGender(row),
    parentName: clean(row.parentName),
    startDate: clean(row.startDate),
    email: clean(row.email),
    city: clean(row.city),
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      rows?: BulkRow[];
      mode?: Mode;
    };

    const rows = Array.isArray(body.rows) ? body.rows : [];
    const mode: Mode =
      body.mode === "create_if_missing" ? "create_if_missing" : "update_only";

    if (!rows.length) {
      return NextResponse.json(
        { ok: false, message: "Data import kosong." },
        { status: 400 },
      );
    }

    const results: Array<{
      rowNumber: number;
      studentId: string;
      status: "updated" | "created" | "skipped" | "not_found" | "invalid";
      message: string;
      changedFields?: string[];
    }> = [];

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const rowNumber = index + 2;
      const studentId = normalizeStudentId(row);

      if (!studentId) {
        results.push({
          rowNumber,
          studentId: "",
          status: "invalid",
          message: "StudentID wajib diisi.",
        });
        continue;
      }

      const patch = buildPatch(row);
      const existing = await getStudentById(studentId, DEFAULT_TENANT_ID);

      if (!existing) {
        if (mode === "update_only") {
          results.push({
            rowNumber,
            studentId,
            status: "not_found",
            message: "StudentID tidak ditemukan. Tidak dibuat baru.",
          });
          continue;
        }

        if (!patch.fullName) {
          results.push({
            rowNumber,
            studentId,
            status: "invalid",
            message: "Siswa baru wajib punya Nama Lengkap.",
          });
          continue;
        }

        if (!patch.program) {
          results.push({
            rowNumber,
            studentId,
            status: "invalid",
            message: "Siswa baru wajib punya Program.",
          });
          continue;
        }

        const newStudent = {
          id: studentId,
          legacyId: "",
          fullName: patch.fullName,
          phone: patch.phone,
          email: patch.email,
          city: patch.city,
          className: patch.className,
          preferredDay: patch.preferredDay,
          preferredTime: patch.preferredTime,
          parentName: patch.parentName,
          gender: patch.gender,
          program: patch.program,
          startDate: patch.startDate,
          memberStatus: "Aktif",
          billingStatus: "belum",
          accessTier: "standard",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        await upsertStudent(newStudent as any, DEFAULT_TENANT_ID);

        results.push({
          rowNumber,
          studentId,
          status: "created",
          message: "Siswa baru berhasil dibuat.",
          changedFields: Object.entries(patch)
            .filter(([, value]) => Boolean(value))
            .map(([key]) => key),
        });
        continue;
      }

      const changedFields: string[] = [];
      const nextStudent = { ...existing } as Record<string, unknown>;

      (Object.entries(patch) as Array<[keyof typeof patch, string]>).forEach(
        ([key, value]) => {
          if (!value) return;

          const currentValue = clean(nextStudent[key]);
          const compareCurrent =
            key === "program" ? currentValue.toUpperCase() : currentValue;

          if (value !== compareCurrent) {
            nextStudent[key] = value;
            changedFields.push(key);
          }
        },
      );

      if (!changedFields.length) {
        results.push({
          rowNumber,
          studentId,
          status: "skipped",
          message: "Tidak ada perubahan data.",
        });
        continue;
      }

      await upsertStudent(
        {
          ...(nextStudent as any),
          id: existing.id || studentId,
        },
        DEFAULT_TENANT_ID,
      );

      results.push({
        rowNumber,
        studentId,
        status: "updated",
        message: "Data siswa berhasil diperbarui.",
        changedFields,
      });
    }

    const summary = {
      totalRows: results.length,
      updated: results.filter((item) => item.status === "updated").length,
      created: results.filter((item) => item.status === "created").length,
      skipped: results.filter((item) => item.status === "skipped").length,
      notFound: results.filter((item) => item.status === "not_found").length,
      invalid: results.filter((item) => item.status === "invalid").length,
      mode,
    };

    return NextResponse.json({
      ok: true,
      message: "Proses import siswa selesai.",
      summary,
      results,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memproses import siswa.",
      },
      { status: 500 },
    );
  }
}