import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  deleteStudentSessionByCookie,
  STUDENT_SESSION_COOKIE,
} from "@/lib/modules/auth/student-auth-repository";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;

    await deleteStudentSessionByCookie(cookieValue);

    const response = NextResponse.json({
      ok: true,
      message: "Logout siswa berhasil.",
    });

    response.cookies.set(STUDENT_SESSION_COOKIE, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal logout siswa.",
      },
      { status: 500 },
    );
  }
}