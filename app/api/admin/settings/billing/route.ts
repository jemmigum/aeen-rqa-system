import { NextResponse } from "next/server";
import {
  getBillingSettings,
  saveBillingSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getBillingSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat billing settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      registrationFeeDefault?: number;
      monthlyFeeDefault?: number;
      dueDayOfMonth?: number;
      gracePeriodDays?: number;
      partialPaymentEnabled?: boolean;
      xenditEnabled?: boolean;
      paymentNotes?: string;
    };

    const data = await saveBillingSettings({
      registrationFeeDefault: Number(body.registrationFeeDefault ?? 150000),
      monthlyFeeDefault: Number(body.monthlyFeeDefault ?? 300000),
      dueDayOfMonth: Number(body.dueDayOfMonth ?? 10),
      gracePeriodDays: Number(body.gracePeriodDays ?? 3),
      partialPaymentEnabled: Boolean(body.partialPaymentEnabled ?? true),
      xenditEnabled: Boolean(body.xenditEnabled ?? false),
      paymentNotes: body.paymentNotes ?? "",
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Billing settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan billing settings",
      },
      { status: 500 }
    );
  }
}