import { NextResponse } from "next/server";
import {
  createStudentLearningHistoryItem,
  listStudentLearningHistory,
  upsertStudentLearningHistoryItem,
} from "@/lib/modules/guru/guru-student-history-repository";
import { rebuildStudentLearningSnapshotFromHistory } from "@/lib/modules/guru/guru-learning-snapshot-repository";
import type { StudentLearningHistoryItem } from "@/types/guru-learning-snapshot";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const studentId = searchParams.get("studentId");
    const limit = Number(searchParams.get("limit") || 20);

    if (!studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "studentId wajib diisi.",
        },
        { status: 400 },
      );
    }

    const data = await listStudentLearningHistory(studentId, { limit });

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
            : "Gagal memuat histori belajar siswa",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: "create" | "upsert";
      historyId?: string;
      item?: Omit<StudentLearningHistoryItem, "id" | "createdAt">;
      partial?: Partial<StudentLearningHistoryItem>;
    };

    let history: StudentLearningHistoryItem;

    if (body.mode === "upsert") {
      if (!body.historyId) {
        return NextResponse.json(
          {
            ok: false,
            message: "historyId wajib diisi untuk mode upsert.",
          },
          { status: 400 },
        );
      }

      history = await upsertStudentLearningHistoryItem(
        body.historyId,
        body.partial || {},
      );
    } else {
      if (!body.item?.studentId) {
        return NextResponse.json(
          {
            ok: false,
            message: "item.studentId wajib diisi.",
          },
          { status: 400 },
        );
      }

      history = await createStudentLearningHistoryItem(body.item);
    }

    const snapshot = await rebuildStudentLearningSnapshotFromHistory(
      history.studentId,
      {
        studentName: history.studentName,
      },
    );

    return NextResponse.json({
      ok: true,
      data: {
        history,
        snapshot,
      },
      message: "Histori belajar siswa berhasil disimpan.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan histori belajar siswa",
      },
      { status: 500 },
    );
  }
}