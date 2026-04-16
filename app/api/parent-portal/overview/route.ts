import { NextResponse } from "next/server";
import { getParentPortalOverview } from "@/lib/modules/parent-portal/parent-portal-repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId") || "";

    if (!studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "studentId wajib diisi.",
        },
        { status: 400 }
      );
    }

    const overview = await getParentPortalOverview(studentId);

    return NextResponse.json({
      ok: true,
      overview,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil parent portal overview.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}