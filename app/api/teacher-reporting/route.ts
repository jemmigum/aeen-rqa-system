import { NextResponse } from "next/server";
import { listTeacherReportingStats } from "@/lib/modules/session-reports/session-report-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET() {
  try {
    const items = await listTeacherReportingStats();

    return NextResponse.json({
      ok: true,
      total: items.length,
      source: isAdminConfigured() ? "firestore" : "mock",
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil teacher reporting stats",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}