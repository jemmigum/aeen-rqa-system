import { NextResponse } from "next/server";
import {
  getClassOperationalData,
  listClasses,
} from "@/lib/modules/classes/class-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

export async function GET() {
  try {
    const [classes, operational] = await Promise.all([
      listClasses(),
      getClassOperationalData(),
    ]);

    return NextResponse.json({
      ok: true,
      total: classes.length,
      source: isAdminConfigured() ? "firestore" : "mock",
      classes,
      operational,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil data kelas",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}