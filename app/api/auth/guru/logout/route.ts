import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  logoutTeacherByCookie,
  TEACHER_SESSION_COOKIE,
} from "@/lib/modules/auth/teacher-auth-repository";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(TEACHER_SESSION_COOKIE)?.value;

    await logoutTeacherByCookie(cookieValue);

    const response = NextResponse.json({
      ok: true,
      message: "Logout guru berhasil.",
    });

    response.cookies.set({
      name: TEACHER_SESSION_COOKIE,
      value: "",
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
          error instanceof Error ? error.message : "Gagal logout guru.",
      },
      { status: 500 },
    );
  }
}