import { NextResponse } from "next/server";
import {
  getGeneralSettings,
  saveGeneralSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getGeneralSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat general settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      institutionName?: string;
      timezone?: string;
      supportWhatsapp?: string;
      supportEmail?: string;
      address?: string;
      notes?: string;
    };

    const data = await saveGeneralSettings({
      institutionName: body.institutionName ?? "",
      timezone: body.timezone ?? "Asia/Jakarta",
      supportWhatsapp: body.supportWhatsapp ?? "",
      supportEmail: body.supportEmail ?? "",
      address: body.address ?? "",
      notes: body.notes ?? "",
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "General settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan general settings",
      },
      { status: 500 }
    );
  }
}