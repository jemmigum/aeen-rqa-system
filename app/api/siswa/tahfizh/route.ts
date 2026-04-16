import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  getStudentSessionByCookie,
  STUDENT_SESSION_COOKIE,
} from "@/lib/modules/auth/student-auth-repository";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type StudentDocShape = {
  studentId?: string;
  id?: string;
  fullName?: string;
  tahfizh?: {
    latest?: string;
    nextTarget?: string;
    note?: string;
    quality?: string;
    teacher?: string;
    updatedAt?: string;
    sessionDate?: string;
  };
};

type TahfizhLogShape = {
  studentId?: string;
  surah?: string;
  surat?: string;
  surahName?: string;
  surah_name?: string;
  ayahFrom?: number | string;
  ayahTo?: number | string;
  fromAyah?: number | string;
  toAyah?: number | string;
  startAyah?: number | string;
  endAyah?: number | string;
  quality?: string;
  grade?: string;
  note?: string;
  notes?: string;
  teacher?: string;
  teacherName?: string;
  teacher_name?: string;
  className?: string;
  createdAt?: string;
  updatedAt?: string;
  sessionDate?: string;
  scheduledDate?: string;
  date?: string;
};

function requireAdminDb() {
  const db = getAdminDb();

  if (!db) {
    throw new Error(
      "Firebase Admin belum siap. Pastikan serviceAccount.json valid.",
    );
  }

  return db;
}

function toSafeString(value: unknown) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function toSafeNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const parsed = Number(String(value || "").trim());
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeDateTime(value: unknown) {
  const text = toSafeString(value);
  if (!text) return "";

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString();
}

function normalizeStudyDate(value: unknown) {
  const text = toSafeString(value);
  if (!text) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatRange(
  surah: string,
  ayahFrom: number | null,
  ayahTo: number | null,
) {
  if (!surah) return "-";
  if (ayahFrom && ayahTo) return `${surah} : ${ayahFrom}-${ayahTo}`;
  if (ayahFrom) return `${surah} : ${ayahFrom}`;
  return surah;
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;

    const sessionResult = await getStudentSessionByCookie(cookieValue);

    if (!sessionResult.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: sessionResult.message,
        },
        { status: 401 },
      );
    }

    const db = requireAdminDb();
    const studentId = sessionResult.profile.studentId;

    const [studentDoc, logsSnap] = await Promise.all([
      db.doc(`tenants/${TENANT_ID}/students/${studentId}`).get(),
      db
        .collection(`tenants/${TENANT_ID}/tahfizhLogs`)
        .where("studentId", "==", studentId)
        .get(),
    ]);

    const studentData = studentDoc.exists
      ? (studentDoc.data() as StudentDocShape)
      : null;

    const logs = logsSnap.docs
      .map((doc) => {
        const data = doc.data() as TahfizhLogShape;

        const surah =
          toSafeString(data.surah) ||
          toSafeString(data.surat) ||
          toSafeString(data.surahName) ||
          toSafeString(data.surah_name);

        const ayahFrom =
          toSafeNumber(data.ayahFrom) ??
          toSafeNumber(data.fromAyah) ??
          toSafeNumber(data.startAyah);

        const ayahTo =
          toSafeNumber(data.ayahTo) ??
          toSafeNumber(data.toAyah) ??
          toSafeNumber(data.endAyah);

        const sessionDate =
          normalizeStudyDate(data.sessionDate) ||
          normalizeStudyDate(data.scheduledDate) ||
          normalizeStudyDate(data.date);

        const updatedAt =
          normalizeDateTime(data.updatedAt) ||
          normalizeDateTime(data.createdAt);

        return {
          id: doc.id,
          surah,
          ayahFrom,
          ayahTo,
          rangeLabel: formatRange(surah, ayahFrom, ayahTo),
          quality: toSafeString(data.quality) || toSafeString(data.grade),
          note: toSafeString(data.note) || toSafeString(data.notes),
          teacher:
            toSafeString(data.teacher) ||
            toSafeString(data.teacherName) ||
            toSafeString(data.teacher_name),
          className: toSafeString(data.className),
          sessionDate,
          updatedAt,
        };
      })
      .sort((a, b) => {
        const aTime = parseInt((a.sessionDate || "").replaceAll("-", ""), 10) || 0;
        const bTime = parseInt((b.sessionDate || "").replaceAll("-", ""), 10) || 0;

        if (bTime !== aTime) {
          return bTime - aTime;
        }

        const aUpdated = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const bUpdated = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return bUpdated - aUpdated;
      });

    const latestLog = logs[0];

    const summary = {
      latestSetoran:
        latestLog?.rangeLabel ||
        toSafeString(studentData?.tahfizh?.latest) ||
        "-",
      nextTarget: toSafeString(studentData?.tahfizh?.nextTarget) || "-",
      quality:
        latestLog?.quality || toSafeString(studentData?.tahfizh?.quality) || "-",
      teacher:
        latestLog?.teacher || toSafeString(studentData?.tahfizh?.teacher) || "-",
      note: latestLog?.note || toSafeString(studentData?.tahfizh?.note) || "-",
      sessionDate:
        latestLog?.sessionDate ||
        normalizeStudyDate(studentData?.tahfizh?.sessionDate) ||
        "",
      updatedAt:
        latestLog?.updatedAt ||
        normalizeDateTime(studentData?.tahfizh?.updatedAt) ||
        "",
      totalLogs: logs.length,
    };

    return NextResponse.json({
      ok: true,
      student: {
        studentId,
        fullName: sessionResult.profile.fullName,
      },
      summary,
      items: logs,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat data tahfizh siswa.",
      },
      { status: 500 },
    );
  }
}