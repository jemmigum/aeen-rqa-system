import { NextResponse } from "next/server";
import { getAdminReportingAlerts } from "@/lib/modules/session-reports/session-monitoring-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET() {
  try {
    const items = await getAdminReportingAlerts();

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
        message: "Gagal memuat reporting alerts",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}