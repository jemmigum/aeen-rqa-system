import { NextResponse } from "next/server";

import { getGuruDashboardSummary } from "@/lib/modules/guru/guru-dashboard-repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const teacherName = searchParams.get("teacherName") || "Ustadz Aji";

    const data = await getGuruDashboardSummary({ teacherName });

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (error) {
    console.error("GET /api/guru/dashboard failed:", error);

    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memuat dashboard guru.",
      },
      { status: 500 }
    );
  }
}