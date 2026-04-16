import { NextResponse } from "next/server";
import {
  getFeatureSettings,
  saveFeatureSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getFeatureSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat feature settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      parentPortalEnabled?: boolean;
      growthEngineEnabled?: boolean;
      automationEngineEnabled?: boolean;
      honorSystemEnabled?: boolean;
      billingSystemEnabled?: boolean;
      decisionEngineEnabled?: boolean;
      schedulerEnabled?: boolean;
    };

    const data = await saveFeatureSettings({
      parentPortalEnabled: Boolean(body.parentPortalEnabled ?? true),
      growthEngineEnabled: Boolean(body.growthEngineEnabled ?? true),
      automationEngineEnabled: Boolean(body.automationEngineEnabled ?? true),
      honorSystemEnabled: Boolean(body.honorSystemEnabled ?? true),
      billingSystemEnabled: Boolean(body.billingSystemEnabled ?? true),
      decisionEngineEnabled: Boolean(body.decisionEngineEnabled ?? true),
      schedulerEnabled: Boolean(body.schedulerEnabled ?? true),
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Feature settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan feature settings",
      },
      { status: 500 }
    );
  }
}