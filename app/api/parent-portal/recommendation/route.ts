import { NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { buildMurajaahRecommendationPayload } from "@/lib/modules/murajaah-advanced/murajaah-insight-helpers";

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

    if (!isAdminConfigured()) {
      return NextResponse.json(
        buildMurajaahRecommendationPayload(studentId, [])
      );
    }

    const collectionRef = getServerCollectionRef("murajaahLogs", DEFAULT_TENANT_ID);

    if (!collectionRef) {
      return NextResponse.json(
        buildMurajaahRecommendationPayload(studentId, [])
      );
    }

    let logs: Record<string, unknown>[] = [];

    try {
      const snapshot = await collectionRef
        .where("studentId", "==", studentId)
        .orderBy("createdAt", "desc")
        .limit(500)
        .get();

      logs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Record<string, unknown>),
      }));
    } catch {
      const snapshot = await collectionRef
        .where("studentId", "==", studentId)
        .limit(500)
        .get();

      logs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Record<string, unknown>),
      }));
    }

    return NextResponse.json(
      buildMurajaahRecommendationPayload(studentId, logs)
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil rekomendasi murajaah.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}