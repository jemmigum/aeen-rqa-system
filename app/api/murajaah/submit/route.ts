import { NextResponse } from "next/server";
import { submitStandaloneMurajaahLog } from "@/lib/modules/murajaah/murajaah-repository";
import type { SubmitStandaloneMurajaahPayload } from "@/types/murajaah-heatmap";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as SubmitStandaloneMurajaahPayload;
    const result = await submitStandaloneMurajaahLog(payload);

    return NextResponse.json({
      ok: true,
      mode: result.mode,
      items: result.items,
      heatmap: result.heatmap,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal submit murajaah siswa",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}