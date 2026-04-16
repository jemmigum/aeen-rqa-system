import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getStudentSessionByCookie,
  STUDENT_SESSION_COOKIE,
} from "@/lib/modules/auth/student-auth-repository";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;

    const result = await getStudentSessionByCookie(cookieValue);

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: result.message,
        },
        { status: 401 },
      );
    }

    return NextResponse.json({
      ok: true,
      profile: result.profile,
      session: {
        studentId: result.session.studentId,
        fullName: result.session.fullName,
        role: result.session.role,
        expiresAt: result.session.expiresAt,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membaca session siswa.",
      },
      { status: 500 },
    );
  }
}