import { NextRequest, NextResponse } from "next/server";
import { markInvoicePaidManual } from "@/lib/modules/invoices/invoice-write-repository";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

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

    const amount =
      typeof body.amount === "number" ? body.amount : Number(body.amount || 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Nominal partial payment tidak valid",
        },
        { status: 400 },
      );
    }

    const result = await markInvoicePaidManual(tenantId, id, {
      tenantId,
      amount,
      paymentMethod: body.paymentMethod || "manual",
      note:
        typeof body.note === "string" && body.note.trim()
          ? body.note.trim()
          : "Partial payment by admin",
      paidAt: typeof body.paidAt === "string" ? body.paidAt : undefined,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/invoices/[id]/partial-payment error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal partial payment invoice",
      },
      { status: 500 },
    );
  }
}