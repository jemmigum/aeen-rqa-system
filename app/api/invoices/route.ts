import { NextRequest, NextResponse } from "next/server";
import { getInvoiceDetail, listInvoices } from "@/lib/modules/invoices/invoice-repository";
import type { InvoiceListFilters } from "@/types/invoice";

const DEFAULT_TENANT_ID = "aeen-main";

function getTenantId(request: NextRequest) {
  return (
    request.nextUrl.searchParams.get("tenantId") ||
    request.headers.get("x-tenant-id") ||
    DEFAULT_TENANT_ID
  );
}

export async function GET(request: NextRequest) {
  try {
    const tenantId = getTenantId(request);
    const searchParams = request.nextUrl.searchParams;
    const invoiceId = searchParams.get("invoiceId");

    if (invoiceId) {
      const detail = await getInvoiceDetail(tenantId, invoiceId);
      return NextResponse.json(detail);
    }

    const filters: InvoiceListFilters = {
      q: searchParams.get("q") ?? undefined,
      studentId: searchParams.get("studentId") ?? undefined,
      classId: searchParams.get("classId") ?? undefined,
      status: (searchParams.get("status") as InvoiceListFilters["status"]) ?? "all",
      urgency: (searchParams.get("urgency") as InvoiceListFilters["urgency"]) ?? "all",
      paymentState:
        (searchParams.get("paymentState") as InvoiceListFilters["paymentState"]) ?? "all",
      dueBucket: (searchParams.get("dueBucket") as InvoiceListFilters["dueBucket"]) ?? "all",
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 100,
    };

    const result = await listInvoices(tenantId, filters);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/invoices error", error);

    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal memuat invoice",
      },
      { status: 500 },
    );
  }
}