import { NextResponse, type NextRequest } from "next/server";
import { listMurajaahLogsByStudent } from "@/lib/modules/murajaah/murajaah-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const items = await listMurajaahLogsByStudent(id);

    return NextResponse.json({
      ok: true,
      source: isAdminConfigured() ? "firestore" : "mock",
      total: items.length,
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil log murajaah siswa",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}