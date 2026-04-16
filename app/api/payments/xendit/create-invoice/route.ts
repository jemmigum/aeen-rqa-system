import { NextRequest, NextResponse } from "next/server";
import { getInvoiceDetail } from "@/lib/modules/invoices/invoice-repository";
import { attachXenditInvoiceToInvoice } from "@/lib/modules/payments/payment-repository";
import { createXenditInvoice } from "@/lib/modules/payments/xendit-client";
import { buildXenditInvoicePayload } from "@/lib/modules/payments/xendit-helpers";
import type { CreateXenditInvoiceBody } from "@/types/payment";

const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_DEFAULT_TENANT_ID || "aeen-main";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateXenditInvoiceBody;
    const tenantId = body.tenantId || DEFAULT_TENANT_ID;

    if (!body.invoiceId) {
      return NextResponse.json(
        { ok: false, message: "invoiceId wajib diisi" },
        { status: 400 },
      );
    }

    const invoiceDetail = await getInvoiceDetail(tenantId, body.invoiceId);

    if (!invoiceDetail.invoice) {
      return NextResponse.json(
        { ok: false, message: "Invoice tidak ditemukan" },
        { status: 404 },
      );
    }

    const invoice = invoiceDetail.invoice;

    if (invoice.outstandingAmount <= 0) {
      return NextResponse.json(
        { ok: false, message: "Invoice sudah lunas" },
        { status: 400 },
      );
    }

    if (invoice.xenditInvoiceUrl && invoice.paymentLinkStatus === "ready") {
      return NextResponse.json({
        ok: true,
        tenantId,
        invoiceId: invoice.id,
        xenditInvoiceId: invoice.xenditInvoiceId ?? "",
        xenditInvoiceUrl: invoice.xenditInvoiceUrl,
        xenditStatus: "PENDING",
        generatedAt: new Date().toISOString(),
      });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const xenditPayload = buildXenditInvoicePayload({
      invoiceId: invoice.id,
      amount: invoice.outstandingAmount,
      description: `Pembayaran invoice ${invoice.invoiceNumber} - ${invoice.studentName ?? "Siswa"}`,
      payerEmail: body.payerEmail || undefined,
      payerName: body.payerName || invoice.guardianName || invoice.studentName || undefined,
      payerPhone: body.payerPhone || undefined,
      successRedirectUrl:
        body.successRedirectUrl ||
        `${appUrl}/siswa/pembayaran?status=success&invoiceId=${invoice.id}`,
      failureRedirectUrl:
        body.failureRedirectUrl ||
        `${appUrl}/siswa/pembayaran?status=failed&invoiceId=${invoice.id}`,
      invoiceDurationSeconds: body.invoiceDurationSeconds ?? 86400,
      metadata: {
        tenantId,
        invoiceNumber: invoice.invoiceNumber,
        studentId: invoice.studentId,
        studentName: invoice.studentName,
      },
    });

    const xenditInvoice = await createXenditInvoice(xenditPayload);

    const result = await attachXenditInvoiceToInvoice({
      tenantId,
      invoiceId: invoice.id,
      xendit: xenditInvoice,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/payments/xendit/create-invoice error", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membuat payment link Xendit",
      },
      { status: 500 },
    );
  }
}