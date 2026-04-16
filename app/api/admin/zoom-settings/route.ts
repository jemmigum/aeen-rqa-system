import { NextResponse } from "next/server";
import {
  getZoomSettings,
  saveZoomSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getZoomSettings();

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat zoom settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: "global" | "class-specific";
      globalZoomLink?: string;
      waitingRoomEnabled?: boolean;
      requirePasscode?: boolean;
    };

    const data = await saveZoomSettings({
      mode: body.mode === "class-specific" ? "class-specific" : "global",
      globalZoomLink: body.globalZoomLink ?? "",
      waitingRoomEnabled: Boolean(body.waitingRoomEnabled ?? true),
      requirePasscode: Boolean(body.requirePasscode ?? false),
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Zoom settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan zoom settings",
      },
      { status: 500 }
    );
  }
}