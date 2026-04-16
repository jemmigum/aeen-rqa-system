import { NextResponse } from "next/server";
import {
  getNotificationSettings,
  saveNotificationSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getNotificationSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat notification settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      inAppEnabled?: boolean;
      emailEnabled?: boolean;
      whatsappEnabled?: boolean;
      paymentReceiptEnabled?: boolean;
      honorStatusEnabled?: boolean;
      adminDigestEnabled?: boolean;
      adminDigestHour?: number;
      copyReminderToAdmin?: boolean;
    };

    const data = await saveNotificationSettings({
      inAppEnabled: Boolean(body.inAppEnabled ?? true),
      emailEnabled: Boolean(body.emailEnabled ?? false),
      whatsappEnabled: Boolean(body.whatsappEnabled ?? true),
      paymentReceiptEnabled: Boolean(body.paymentReceiptEnabled ?? true),
      honorStatusEnabled: Boolean(body.honorStatusEnabled ?? true),
      adminDigestEnabled: Boolean(body.adminDigestEnabled ?? true),
      adminDigestHour: Number(body.adminDigestHour ?? 18),
      copyReminderToAdmin: Boolean(body.copyReminderToAdmin ?? true),
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Notification settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan notification settings",
      },
      { status: 500 }
    );
  }
}