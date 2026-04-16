import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminDb } from "@/lib/firebase/admin";
import {
  getStudentSessionByCookie,
  STUDENT_SESSION_COOKIE,
} from "@/lib/modules/auth/student-auth-repository";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type FirestoreTimestampLike = {
  toDate?: () => Date;
  seconds?: number;
  nanoseconds?: number;
};

type PaymentDocShape = {
  id?: string;
  studentId?: string;
  fullName?: string;
  amount?: number | string;
  bank?: string;
  billingPeriod?: string;
  bonusDays?: number | string;
  paymentDate?: unknown;
  paymentMethod?: string;
  periodEnd?: unknown;
  periodStart?: unknown;
  program?: string;
  proofUrl?: string;
  note?: string;
  status?: string;
  accessEndAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  source?: {
    actorName?: string;
    channel?: string;
  };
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
  const parsed = Number(String(value ?? "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeDate(value: unknown) {
  if (!value) return "";

  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toISOString();
    }
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  const timestamp = value as FirestoreTimestampLike;

  if (typeof timestamp?.toDate === "function") {
    return timestamp.toDate().toISOString();
  }

  if (typeof timestamp?.seconds === "number") {
    return new Date(timestamp.seconds * 1000).toISOString();
  }

  return "";
}

function deriveAccessLabel(
  status: string,
  accessEndAt: string,
  periodEnd: string,
) {
  const normalizedStatus = toSafeString(status).toLowerCase();
  const target = accessEndAt || periodEnd;

  if (normalizedStatus === "paid" && target) {
    const endDate = new Date(target);
    if (!Number.isNaN(endDate.getTime())) {
      const now = new Date();
      const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      );
      const startOfTarget = new Date(
        endDate.getFullYear(),
        endDate.getMonth(),
        endDate.getDate(),
      );

      if (startOfTarget.getTime() < startOfToday.getTime()) {
        return "Expired";
      }

      const diffDays = Math.ceil(
        (startOfTarget.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
      );

      if (diffDays <= 7) {
        return "Hampir Habis";
      }

      return "Aktif";
    }
  }

  if (normalizedStatus === "paid") return "Aktif";
  if (normalizedStatus === "pending_review") return "Menunggu Review";
  if (normalizedStatus === "rejected") return "Ditolak";

  return toSafeString(status) || "Unknown";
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

    const paymentsSnap = await db
      .collection(`tenants/${TENANT_ID}/payments`)
      .where("studentId", "==", studentId)
      .get();

    const items = paymentsSnap.docs
      .map((doc) => {
        const data = doc.data() as PaymentDocShape;

        const paymentDate = normalizeDate(data.paymentDate);
        const periodStart = normalizeDate(data.periodStart);
        const periodEnd = normalizeDate(data.periodEnd);
        const accessEndAt = normalizeDate(data.accessEndAt);
        const updatedAt =
          normalizeDate(data.updatedAt) || normalizeDate(data.createdAt);

        return {
          id: data.id || doc.id,
          studentId: toSafeString(data.studentId),
          fullName: toSafeString(data.fullName),
          amount: toSafeNumber(data.amount),
          bank: toSafeString(data.bank),
          billingPeriod: toSafeString(data.billingPeriod),
          bonusDays: toSafeNumber(data.bonusDays),
          paymentDate,
          paymentMethod: toSafeString(data.paymentMethod),
          periodStart,
          periodEnd,
          program: toSafeString(data.program),
          proofUrl: toSafeString(data.proofUrl),
          note: toSafeString(data.note),
          status: toSafeString(data.status),
          accessEndAt,
          updatedAt,
          accessLabel: deriveAccessLabel(
            toSafeString(data.status),
            accessEndAt,
            periodEnd,
          ),
          source: {
            actorName: toSafeString(data.source?.actorName),
            channel: toSafeString(data.source?.channel),
          },
        };
      })
      .sort((a, b) => {
        const aTime = a.paymentDate ? new Date(a.paymentDate).getTime() : 0;
        const bTime = b.paymentDate ? new Date(b.paymentDate).getTime() : 0;
        return bTime - aTime;
      });

    const latestPaid = items.find((item) => item.status.toLowerCase() === "paid");
    const summary = {
      totalPayments: items.length,
      latestProgram: latestPaid?.program || "-",
      latestAmount: latestPaid?.amount || 0,
      latestPaymentDate: latestPaid?.paymentDate || "",
      latestPeriodStart: latestPaid?.periodStart || "",
      latestPeriodEnd: latestPaid?.periodEnd || "",
      latestAccessEndAt: latestPaid?.accessEndAt || "",
      latestStatus: latestPaid?.accessLabel || "-",
    };

    return NextResponse.json({
      ok: true,
      student: {
        studentId,
        fullName: sessionResult.profile.fullName,
      },
      summary,
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat histori pembayaran siswa.",
      },
      { status: 500 },
    );
  }
}