import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type ServiceAccountShape = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type ProgramCode = "RQA" | "LITE" | "TNO" | "OSHA";
type BillingPeriod = "monthly" | "quarterly" | "semester" | "yearly";
type PaymentStatus = "pending_review" | "paid" | "rejected";

type PaymentCreateBody = {
  studentId?: string;
  fullName?: string;
  program?: ProgramCode;
  billingPeriod?: BillingPeriod;
  amount?: number;
  paymentDate?: string;
  periodStart?: string;
  bank?: string;
  paymentMethod?: string;
  proofUrl?: string;
  note?: string;
  bonusDays?: number;
  actorName?: string;
  status?: PaymentStatus;
};

type PaymentListItem = {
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

let adminApp: App | null = null;
let adminDb: Firestore | null = null;

const PROGRAM_PRICING: Record<ProgramCode, Partial<Record<BillingPeriod, number>>> = {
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

function clean(value?: string | null) {
  return (value || "").trim();
}

function nowIso() {
  return new Date().toISOString();
}

function getServiceAccountPath() {
  return process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";
}

function loadServiceAccount(): ServiceAccount {
  const filePath = path.resolve(process.cwd(), getServiceAccountPath());
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as ServiceAccountShape;

  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: parsed.private_key.replace(/\\n/g, "\n"),
  };
}

function getDb() {
  if (adminDb) return adminDb;

  if (!adminApp) {
    if (getApps().length > 0) {
      adminApp = getApps()[0] ?? null;
    }

    if (!adminApp) {
      adminApp = initializeApp({
        credential: cert(loadServiceAccount()),
      });
    }
  }

  adminDb = getFirestore(adminApp);
  return adminDb;
}

function paymentsCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/payments`);
}

function studentsCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/students`);
}

function memberAccessCollection() {
  return getDb().collection(`tenants/${TENANT_ID}/memberAccess`);
}

function normalizeProgram(value: unknown): ProgramCode | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toUpperCase();
  if (v === "RQA" || v === "LITE" || v === "TNO" || v === "OSHA") return v;
  return null;
}

function normalizeBillingPeriod(value: unknown): BillingPeriod | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  if (v === "monthly" || v === "quarterly" || v === "semester" || v === "yearly") {
    return v;
  }
  return null;
}

function normalizeStatus(value: unknown): PaymentStatus {
  if (typeof value !== "string") return "paid";
  const v = value.trim().toLowerCase();
  if (v === "pending_review" || v === "paid" || v === "rejected") return v;
  return "paid";
}

function parseDateInput(value?: string | null) {
  const raw = clean(value);
  if (!raw) return null;

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function formatDate(value: Date) {
  return value.toISOString().slice(0, 10);
}

function addDays(baseDate: Date, days: number) {
  const result = new Date(baseDate);
  result.setDate(result.getDate() + days);
  return result;
}

function calculatePeriodEnd(periodStart: Date, billingPeriod: BillingPeriod) {
  const year = periodStart.getFullYear();
  const month = periodStart.getMonth();
  const day = periodStart.getDate();

  if (billingPeriod === "monthly") {
    return new Date(year, month + 1, day - 1);
  }

  if (billingPeriod === "quarterly") {
    return new Date(year, month + 3, day - 1);
  }

  if (billingPeriod === "semester") {
    return new Date(year, month + 6, day - 1);
  }

  return new Date(year + 1, month, day - 1);
}

function getAmount(program: ProgramCode, billingPeriod: BillingPeriod) {
  return PROGRAM_PRICING[program][billingPeriod] ?? 0;
}

function timestampToIso(value: unknown) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return "";
}

function toPaymentListItem(
  id: string,
  raw: Record<string, unknown>,
): PaymentListItem {
  return {
    id,
    studentId: typeof raw.studentId === "string" ? raw.studentId : "",
    fullName: typeof raw.fullName === "string" ? raw.fullName : "",
    program: typeof raw.program === "string" ? raw.program : "",
    billingPeriod: typeof raw.billingPeriod === "string" ? raw.billingPeriod : "",
    amount: Number(raw.amount || 0),
    paymentDate: timestampToIso(raw.paymentDate),
    periodStart: timestampToIso(raw.periodStart),
    periodEnd: timestampToIso(raw.periodEnd),
    bonusDays: Number(raw.bonusDays || 0),
    accessEndAt: timestampToIso(raw.accessEndAt),
    bank: typeof raw.bank === "string" ? raw.bank : "",
    paymentMethod: typeof raw.paymentMethod === "string" ? raw.paymentMethod : "",
    proofUrl: typeof raw.proofUrl === "string" ? raw.proofUrl : "",
    note: typeof raw.note === "string" ? raw.note : "",
    status: typeof raw.status === "string" ? raw.status : "",
    createdAt: timestampToIso(raw.createdAt),
    updatedAt: timestampToIso(raw.updatedAt),
  };
}

export async function GET(request: NextRequest) {
  try {
    const studentId = request.nextUrl.searchParams.get("studentId");
    const limitParam = Number(request.nextUrl.searchParams.get("limit") || 100);
    const limitValue = Number.isFinite(limitParam)
      ? Math.max(1, Math.min(500, limitParam))
      : 100;

    const paymentsRef = paymentsCollection();
    let snap;

    if (studentId) {
      snap = await paymentsRef
        .where("studentId", "==", studentId)
        .orderBy("createdAt", "desc")
        .limit(limitValue)
        .get();
    } else {
      snap = await paymentsRef.orderBy("createdAt", "desc").limit(limitValue).get();
    }

    const items = snap.docs
      .filter((doc) => doc.id !== "_meta")
      .map((doc) => toPaymentListItem(doc.id, doc.data() as Record<string, unknown>));

    return NextResponse.json({
      ok: true,
      items,
      summary: {
        total: items.length,
        totalPaid: items.filter((item) => item.status === "paid").length,
        totalPendingReview: items.filter((item) => item.status === "pending_review").length,
        totalRejected: items.filter((item) => item.status === "rejected").length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data pembayaran.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as PaymentCreateBody;

    const studentId = clean(body.studentId);
    const fullName = clean(body.fullName);
    const bank = clean(body.bank);
    const paymentMethod = clean(body.paymentMethod) || "manual";
    const proofUrl = clean(body.proofUrl);
    const note = clean(body.note);
    const actorName = clean(body.actorName) || "admin-panel";

    const program = normalizeProgram(body.program);
    const billingPeriod = normalizeBillingPeriod(body.billingPeriod);
    const paymentDate = parseDateInput(body.paymentDate);
    const periodStart = parseDateInput(body.periodStart);
    const bonusDays = Number(body.bonusDays || 0);
    const status = normalizeStatus(body.status);

    if (!studentId) {
      return NextResponse.json(
        { ok: false, message: "studentId wajib diisi." },
        { status: 400 },
      );
    }

    if (!fullName) {
      return NextResponse.json(
        { ok: false, message: "Nama siswa wajib diisi." },
        { status: 400 },
      );
    }

    if (!program) {
      return NextResponse.json(
        { ok: false, message: "Program tidak valid." },
        { status: 400 },
      );
    }

    if (!billingPeriod) {
      return NextResponse.json(
        { ok: false, message: "Jenis bayar tidak valid." },
        { status: 400 },
      );
    }

    if (!paymentDate) {
      return NextResponse.json(
        { ok: false, message: "Tanggal bayar wajib valid." },
        { status: 400 },
      );
    }

    if (!periodStart) {
      return NextResponse.json(
        { ok: false, message: "Periode awal wajib valid." },
        { status: 400 },
      );
    }

    const periodEnd = calculatePeriodEnd(periodStart, billingPeriod);
    const accessEndAt = addDays(periodEnd, bonusDays);

    const amount =
      typeof body.amount === "number" && body.amount > 0
        ? body.amount
        : getAmount(program, billingPeriod);

    if (!amount || amount <= 0) {
      return NextResponse.json(
        { ok: false, message: "Nominal bayar tidak valid." },
        { status: 400 },
      );
    }

    const paymentId = `${studentId}_${formatDate(periodStart)}_${program}_${billingPeriod}`;

    const db = getDb();
    const batch = db.batch();

    const paymentRef = paymentsCollection().doc(paymentId);
    const studentRef = studentsCollection().doc(studentId);
    const memberAccessRef = memberAccessCollection().doc(studentId);

    batch.set(
      paymentRef,
      {
        id: paymentId,
        studentId,
        fullName,
        program,
        billingPeriod,
        amount,
        paymentDate,
        periodStart,
        periodEnd,
        bonusDays,
        accessEndAt,
        bank,
        paymentMethod,
        proofUrl,
        note,
        status,
        source: {
          channel: "admin-manual-entry",
          actorName,
        },
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    batch.set(
      studentRef,
      {
        billing: {
          currentStatus: status === "paid" ? "paid" : "pending_review",
          monthlyFee: String(getAmount(program, "monthly") || ""),
          nextDueDate: formatDate(accessEndAt),
          currentProgram: program,
          currentBillingPeriod: billingPeriod,
          lastPaymentDate: formatDate(paymentDate),
          lastSubmittedAmount: amount,
          lastSubmittedPaymentId: paymentId,
          periodStart: formatDate(periodStart),
          periodEnd: formatDate(periodEnd),
          bonusDays,
        },
        updatedAt: nowIso(),
      },
      { merge: true },
    );

    batch.set(
      memberAccessRef,
      {
        studentId,
        memberStatus: status === "paid" ? "active" : "active_candidate",
        accessTier:
          status === "paid"
            ? program === "RQA" || program === "OSHA"
              ? "premium"
              : "active"
            : "candidate",
        activeProgram: program,
        billingPeriod,
        activationSource: status === "paid" ? "admin_payment_confirmed" : "payment_submitted",
        accessStartAt: formatDate(periodStart),
        accessEndAt: formatDate(accessEndAt),
        lastActivationAt: nowIso(),
        affiliateStatus: "eligible",
        updatedAt: nowIso(),
        lastSubmittedPaymentId: paymentId,
      },
      { merge: true },
    );

    await batch.commit();

    return NextResponse.json({
      ok: true,
      message:
        status === "paid"
          ? "Pembayaran berhasil disimpan dan akses member langsung diperbarui."
          : "Pembayaran berhasil disimpan dan menunggu review.",
      paymentId,
      payment: {
        studentId,
        fullName,
        program,
        billingPeriod,
        amount,
        paymentDate: formatDate(paymentDate),
        periodStart: formatDate(periodStart),
        periodEnd: formatDate(periodEnd),
        accessEndAt: formatDate(accessEndAt),
        bonusDays,
        bank,
        paymentMethod,
        proofUrl,
        note,
        status,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan pembayaran.",
      },
      { status: 500 },
    );
  }
}