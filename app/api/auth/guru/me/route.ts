import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getTeacherSessionByCookie,
  TEACHER_SESSION_COOKIE,
} from "@/lib/modules/auth/teacher-auth-repository";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(TEACHER_SESSION_COOKIE)?.value;

    const result = await getTeacherSessionByCookie(cookieValue);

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
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membaca session guru.",
      },
      { status: 500 },
    );
  }
}