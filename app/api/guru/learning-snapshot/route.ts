import { NextResponse } from "next/server";
import {
  getStudentLearningSnapshot,
  getStudentLearningSnapshotsByIds,
  rebuildStudentLearningSnapshotFromHistory,
} from "@/lib/modules/guru/guru-learning-snapshot-repository";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const studentId = searchParams.get("studentId");
    const studentName = searchParams.get("studentName") || "";
    const studentIds = searchParams
      .get("studentIds")
      ?.split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (studentIds && studentIds.length > 0) {
      const data = await getStudentLearningSnapshotsByIds(
        studentIds.map((id) => ({
          studentId: id,
        })),
      );

      return NextResponse.json({
        ok: true,
        data,
      });
    }

    if (!studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "studentId wajib diisi.",
        },
        { status: 400 },
      );
    }

    const data = await getStudentLearningSnapshot(studentId, {
      studentName,
      fallbackToHistory: true,
    });

    return NextResponse.json({
      ok: true,
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat learning snapshot siswa",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      studentId?: string;
      studentName?: string;
    };

    if (!body.studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "studentId wajib diisi.",
        },
        { status: 400 },
      );
    }

    const data = await rebuildStudentLearningSnapshotFromHistory(body.studentId, {
      studentName: body.studentName || "",
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Learning snapshot berhasil direbuild dari history.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal rebuild learning snapshot siswa",
      },
      { status: 500 },
    );
  }
}