import { NextResponse } from "next/server";
import { getAdminSessionMonitoringDashboard } from "@/lib/modules/session-reports/session-monitoring-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET() {
  try {
    const data = await getAdminSessionMonitoringDashboard();

    return NextResponse.json({
      ok: true,
      source: isAdminConfigured() ? "firestore" : "mock",
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memuat dashboard monitoring session",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}