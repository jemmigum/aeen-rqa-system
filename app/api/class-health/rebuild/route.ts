import { NextResponse } from "next/server";
import { rebuildClassHealthSnapshots } from "@/lib/modules/classes/class-repository";

export async function POST() {
  try {
    const result = await rebuildClassHealthSnapshots();

    return NextResponse.json({
      ok: true,
      message: "Class health berhasil direbuild",
      mode: result.mode,
      count: result.count,
      items: result.items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal rebuild class health",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}