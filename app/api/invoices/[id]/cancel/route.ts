import { NextRequest, NextResponse } from "next/server";
import * as firebaseAdminModule from "@/lib/firebase/admin";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

type FirestoreLike = {
  collection: (path: string) => {
    doc: (id: string) => {
      update: (data: Record<string, unknown>) => Promise<void>;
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

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));

    const tenantId =
      request.nextUrl.searchParams.get("tenantId") ||
      request.headers.get("x-tenant-id") ||
      body.tenantId ||
      DEFAULT_TENANT_ID;

    const db = getDb();

    await db.collection(invoicesPath(tenantId)).doc(id).update({
      status: "cancelled",
      paymentLinkStatus: "expired",
      note:
        typeof body.note === "string" && body.note.trim()
          ? body.note.trim()
          : "Invoice dibatalkan oleh admin",
      updatedAt: new Date(),
    });

    return NextResponse.json({
      ok: true,
      tenantId,
      invoiceId: id,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("POST /api/invoices/[id]/cancel error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal cancel invoice",
      },
      { status: 500 },
    );
  }
}