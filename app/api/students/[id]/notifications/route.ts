import { NextResponse, type NextRequest } from "next/server";
import { getStudentReminderInbox } from "@/lib/modules/reminders/reminder-parent-repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: studentId } = await context.params;

    if (!studentId) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student ID wajib diisi.",
        },
        { status: 400 }
      );
    }

    const result = await getStudentReminderInbox(studentId);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil inbox reminder siswa.",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}