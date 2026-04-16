import { NextResponse } from "next/server";
import {
  getClassOpsSettings,
  saveClassOpsSettings,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const data = await getClassOpsSettings();
    return NextResponse.json({ ok: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat class ops settings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      defaultClassCapacity?: number;
      minHealthyClassCapacity?: number;
      maxHealthyClassCapacity?: number;
      regroupThreshold?: number;
      mergeBelowCount?: number;
      splitAboveCount?: number;
      allowSimulationOnly?: boolean;
    };

    const data = await saveClassOpsSettings({
      defaultClassCapacity: Number(body.defaultClassCapacity ?? 10),
      minHealthyClassCapacity: Number(body.minHealthyClassCapacity ?? 7),
      maxHealthyClassCapacity: Number(body.maxHealthyClassCapacity ?? 12),
      regroupThreshold: Number(body.regroupThreshold ?? 3),
      mergeBelowCount: Number(body.mergeBelowCount ?? 4),
      splitAboveCount: Number(body.splitAboveCount ?? 13),
      allowSimulationOnly: Boolean(body.allowSimulationOnly ?? true),
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Class ops settings berhasil disimpan",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan class ops settings",
      },
      { status: 500 }
    );
  }
}