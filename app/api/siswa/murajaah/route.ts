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
  murajaah?: {
    pages?: string;
    quality?: string;
    note?: string;
    updatedAt?: string;
  };
};

type MurajaahLogShape = {
  studentId?: string;
  pageFrom?: number | string;
  pageTo?: number | string;
  startPage?: number | string;
  endPage?: number | string;
  pages?: string;
  minutes?: number | string;
  repeatMinutes?: number | string;
  durationMinutes?: number | string;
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

function normalizeDate(value: unknown) {
  const text = toSafeString(value);
  if (!text) return "";

  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;

  return date.toISOString();
}

function formatPages(
  pageFrom: number | null,
  pageTo: number | null,
  pagesText: string,
) {
  if (pagesText) return pagesText;
  if (pageFrom && pageTo) return `${pageFrom}-${pageTo}`;
  if (pageFrom) return `${pageFrom}`;
  return "-";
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
        .collection(`tenants/${TENANT_ID}/murajaahLogs`)
        .where("studentId", "==", studentId)
        .get(),
    ]);

    const studentData = studentDoc.exists
      ? (studentDoc.data() as StudentDocShape)
      : null;

    const logs = logsSnap.docs
      .map((doc) => {
        const data = doc.data() as MurajaahLogShape;

        const pageFrom =
          toSafeNumber(data.pageFrom) ?? toSafeNumber(data.startPage);
        const pageTo = toSafeNumber(data.pageTo) ?? toSafeNumber(data.endPage);
        const pagesText = toSafeString(data.pages);

        const updatedAt =
          normalizeDate(data.updatedAt) ||
          normalizeDate(data.createdAt) ||
          normalizeDate(data.sessionDate) ||
          normalizeDate(data.date);

        return {
          id: doc.id,
          pages: formatPages(pageFrom, pageTo, pagesText),
          pageFrom,
          pageTo,
          minutes:
            toSafeNumber(data.minutes) ??
            toSafeNumber(data.repeatMinutes) ??
            toSafeNumber(data.durationMinutes),
          quality: toSafeString(data.quality) || toSafeString(data.grade),
          note: toSafeString(data.note) || toSafeString(data.notes),
          teacher:
            toSafeString(data.teacher) ||
            toSafeString(data.teacherName) ||
            toSafeString(data.teacher_name),
          className: toSafeString(data.className),
          updatedAt,
        };
      })
      .sort((a, b) => {
        const aTime = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const bTime = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return bTime - aTime;
      });

    const latestLog = logs[0];

    const totalMinutes = logs.reduce((sum, item) => {
      return sum + (item.minutes || 0);
    }, 0);

    const summary = {
      latestPages:
        latestLog?.pages || toSafeString(studentData?.murajaah?.pages) || "-",
      quality:
        latestLog?.quality ||
        toSafeString(studentData?.murajaah?.quality) ||
        "-",
      note: latestLog?.note || toSafeString(studentData?.murajaah?.note) || "-",
      teacher: latestLog?.teacher || "-",
      updatedAt:
        latestLog?.updatedAt ||
        normalizeDate(studentData?.murajaah?.updatedAt) ||
        "",
      totalLogs: logs.length,
      totalMinutes,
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
            : "Gagal memuat data murajaah siswa.",
      },
      { status: 500 },
    );
  }
}