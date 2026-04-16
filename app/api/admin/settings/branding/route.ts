import { NextResponse } from "next/server";
import {
  getBrandingSettings,
  saveBrandingSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getBrandingSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat branding settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      heroTitle?: string;
      heroSubtitle?: string;
      primaryColor?: string;
      accentColor?: string;
      logoUrl?: string;
      footerText?: string;
    };

    const data = await saveBrandingSettings({
      heroTitle: body.heroTitle ?? "",
      heroSubtitle: body.heroSubtitle ?? "",
      primaryColor: body.primaryColor ?? "#25869a",
      accentColor: body.accentColor ?? "#fbad3f",
      logoUrl: body.logoUrl ?? "",
      footerText: body.footerText ?? "",
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Branding settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan branding settings",
      },
      { status: 500 }
    );
  }
}