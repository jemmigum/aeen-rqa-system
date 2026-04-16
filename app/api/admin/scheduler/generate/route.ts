import { NextResponse } from "next/server";
import { generateAndPersistSessions } from "@/lib/modules/scheduler-admin/scheduler-admin-engine";

export async function POST() {
  try {
    const tenantId = "aeen-main";
    const result = await generateAndPersistSessions(tenantId);

    return NextResponse.json({
      ok: true,
      generated: result.items.length,
      items: result.items,
      scheduler: result.scheduler,
      message: `Generate schedule selesai. Session dibuat: ${result.items.length}.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal generate schedule admin.",
      },
      { status: 500 }
    );
  }
}