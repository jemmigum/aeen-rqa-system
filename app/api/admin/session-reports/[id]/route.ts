import { NextResponse, type NextRequest } from "next/server";
import { getSessionReportBundle } from "@/lib/modules/session-reports/session-report-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const data = await getSessionReportBundle(id);

    if (!data) {
      return NextResponse.json(
        {
          ok: false,
          message: "Detail session report admin tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      source: isAdminConfigured() ? "firestore" : "mock",
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil detail admin session report",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}