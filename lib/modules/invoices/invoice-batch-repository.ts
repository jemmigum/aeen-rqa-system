import * as firebaseAdminModule from "@/lib/firebase/admin";
import { recheckInvoices } from "@/lib/modules/invoices/invoice-repository";
import {
  buildCycleInvoiceDoc,
  generateInvoiceId,
  generateInvoiceNumber,
  type InvoiceCycleStudentSeed,
} from "@/lib/modules/invoices/invoice-batch-helpers";
import type {
  GenerateInvoiceCycleInput,
  GenerateInvoiceCycleResponse,
} from "@/types/billing-cycle";

type UnknownRecord = Record<string, unknown>;

type FirestoreLike = {
  collection: (path: string) => {
    get: () => Promise<{
      docs: Array<{
        id: string;
        data: () => UnknownRecord;
      }>;
    }>;
    doc: (id: string) => {
      set: (data: UnknownRecord, options?: { merge?: boolean }) => Promise<void>;
      update: (data: UnknownRecord) => Promise<void>;
      get: () => Promise<{
        exists: boolean;
        id: string;
        data: () => UnknownRecord;
      }>;
    };
    where: (
      field: string,
      op: FirebaseFirestore.WhereFilterOp,
      value: unknown,
    ) => {
      get: () => Promise<{
        docs: Array<{
          id: string;
          data: () => UnknownRecord;
        }>;
      }>;
    };
  };
};

function getDb(): FirestoreLike {
  const maybeDb =
    (firebaseAdminModule as Record<string, unknown>).adminDb ??
    (firebaseAdminModule as Record<string, unknown>).db ??
    (firebaseAdminModule as Record<string, unknown>).firestore;

  if (
    !maybeDb ||
    typeof maybeDb !== "object" ||
    typeof (maybeDb as { collection?: unknown }).collection !== "function"
  ) {
    throw new Error('Firestore admin instance tidak ditemukan di "@/lib/firebase/admin".');
  }

  return maybeDb as FirestoreLike;
}

function invoicesPath(tenantId: string) {
  return `tenants/${tenantId}/invoices`;
}

function studentsPath(tenantId: string) {
  return `tenants/${tenantId}/students`;
}

function normalizeStudentSeed(
  id: string,
  raw: UnknownRecord,
): InvoiceCycleStudentSeed {
  return {
    id,
    fullName:
      typeof raw.fullName === "string"
        ? raw.fullName
        : typeof raw.studentName === "string"
          ? raw.studentName
          : null,
    guardianName:
      typeof raw.guardianName === "string"
        ? raw.guardianName
        : typeof raw.parentName === "string"
          ? raw.parentName
          : null,
    classId: typeof raw.classId === "string" ? raw.classId : null,
    className:
      typeof raw.className === "string"
        ? raw.className
        : typeof raw.program === "string"
          ? raw.program
          : null,
  };
}

async function getTargetStudents(
  tenantId: string,
  input: GenerateInvoiceCycleInput,
): Promise<InvoiceCycleStudentSeed[]> {
  const db = getDb();
  const collection = db.collection(studentsPath(tenantId));

  if (Array.isArray(input.studentIds) && input.studentIds.length > 0) {
    const docs = await Promise.all(
      input.studentIds.map((id) => collection.doc(id).get()),
    );

    return docs
      .filter((doc) => doc.exists)
      .map((doc) => normalizeStudentSeed(doc.id, doc.data()));
  }

  const snapshot = await collection.get();
  let students = snapshot.docs.map((doc) => normalizeStudentSeed(doc.id, doc.data()));

  if (Array.isArray(input.classIds) && input.classIds.length > 0) {
    students = students.filter(
      (student) => student.classId && input.classIds?.includes(student.classId),
    );
  }

  return students;
}

export async function generateInvoicesByCycle(
  tenantId: string,
  input: GenerateInvoiceCycleInput,
): Promise<GenerateInvoiceCycleResponse> {
  const db = getDb();

  if (!input.amount || input.amount <= 0) {
    throw new Error("Nominal billing cycle harus lebih dari 0");
  }

  const students = await getTargetStudents(tenantId, input);

  if (!students.length) {
    throw new Error("Tidak ada siswa target untuk generate invoice cycle");
  }

  const results: GenerateInvoiceCycleResponse["items"] = [];

  for (const student of students) {
    const invoiceId = generateInvoiceId();
    const invoiceNumber = generateInvoiceNumber();

    const doc = buildCycleInvoiceDoc({
      input: {
        ...input,
        tenantId,
      },
      student,
      invoiceId,
      invoiceNumber,
    });

    await db.collection(invoicesPath(tenantId)).doc(invoiceId).set(doc);

    await recheckInvoices(tenantId, { invoiceId });

    results.push({
      invoiceId,
      invoiceNumber,
      studentId: student.id,
      studentName: student.fullName,
      classId: student.classId ?? null,
      className: student.className ?? null,
    });
  }

  return {
    ok: true,
    tenantId,
    count: results.length,
    items: results,
    generatedAt: new Date().toISOString(),
  };
}