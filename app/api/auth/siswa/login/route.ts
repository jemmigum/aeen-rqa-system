import { NextResponse } from "next/server";
import {
  createStudentSession,
  STUDENT_SESSION_COOKIE,
  STUDENT_SESSION_MAX_AGE_SECONDS,
  verifyStudentLogin,
} from "@/lib/modules/auth/student-auth-repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };

    const result = await verifyStudentLogin({
      username: body.username || "",
      password: body.password || "",
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: result.message,
        },
        { status: 400 },
      );
    }

    const { cookieValue, session } = await createStudentSession(result.profile);

    const response = NextResponse.json({
      ok: true,
      message: "Login siswa berhasil.",
      profile: result.profile,
      session: {
        studentId: session.studentId,
        fullName: session.fullName,
        role: session.role,
        expiresAt: session.expiresAt,
      },
    });

    response.cookies.set(STUDENT_SESSION_COOKIE, cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: STUDENT_SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal login siswa.",
      },
      { status: 500 },
    );
  }
}