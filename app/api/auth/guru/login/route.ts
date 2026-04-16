import { NextResponse } from "next/server";
import {
  loginTeacher,
  TEACHER_SESSION_COOKIE,
} from "@/lib/modules/auth/teacher-auth-repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };

    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "").trim();

    if (!username) {
      return NextResponse.json(
        {
          ok: false,
          message: "Username guru wajib diisi.",
        },
        { status: 400 },
      );
    }

    if (!password) {
      return NextResponse.json(
        {
          ok: false,
          message: "Password guru wajib diisi.",
        },
        { status: 400 },
      );
    }

    const result = await loginTeacher({ username, password });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: result.message,
        },
        { status: 401 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      message: result.message,
      profile: result.profile,
      redirectTo: "/guru",
    });

    response.cookies.set({
      name: TEACHER_SESSION_COOKIE,
      value: result.cookieValue,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal login guru.",
      },
      { status: 500 },
    );
  }
}