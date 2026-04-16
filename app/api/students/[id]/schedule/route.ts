import { NextRequest, NextResponse } from "next/server";
import {
  listStudentActiveScheduleAssignments,
  replaceStudentScheduleAssignments,
} from "@/lib/modules/students/student-schedule-repository";
import type { SaveStudentSchedulePayload } from "@/types/student-schedule";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student ID tidak valid.",
        },
        { status: 400 }
      );
    }

    const items = await listStudentActiveScheduleAssignments(id);

    return NextResponse.json({
      ok: true,
      source: "firestore",
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat jadwal siswa.",
      },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as SaveStudentSchedulePayload;

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student ID tidak valid.",
        },
        { status: 400 }
      );
    }

    if (!body?.program) {
      return NextResponse.json(
        {
          ok: false,
          message: "Program wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (!Array.isArray(body?.slots) || body.slots.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Slot jadwal wajib diisi.",
        },
        { status: 400 }
      );
    }

    const result = await replaceStudentScheduleAssignments({
      ...body,
      studentId: id,
    });

    return NextResponse.json({
      ok: result.ok,
      source: result.mode,
      items: result.assignments,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan jadwal siswa.",
      },
      { status: 500 }
    );
  }
}