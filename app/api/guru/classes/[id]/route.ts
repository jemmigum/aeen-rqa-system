import { NextResponse, type NextRequest } from "next/server";
import { getTeacherClassSessionContext } from "@/lib/modules/classes/class-roster-repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const data = await getTeacherClassSessionContext(id);

    return NextResponse.json({
      ok: true,
      source: data.source,
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memuat roster kelas guru",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}