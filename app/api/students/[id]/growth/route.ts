import { NextResponse, type NextRequest } from "next/server";
import { getStudentGrowthOverview } from "@/lib/modules/growth/growth-repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: studentId } = await context.params;

    if (!studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student ID wajib diisi.",
        },
        { status: 400 }
      );
    }

    const overview = await getStudentGrowthOverview(studentId);

    return NextResponse.json({
      ok: true,
      overview,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil student growth overview.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}