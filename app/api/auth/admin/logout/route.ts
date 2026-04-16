import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  logoutAdminByCookie,
} from "@/lib/modules/auth/admin-auth-repository";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    await logoutAdminByCookie(cookieValue);

    const response = NextResponse.json({
      ok: true,
      message: "Logout admin berhasil.",
    });

    response.cookies.set({
      name: ADMIN_SESSION_COOKIE,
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
          error instanceof Error ? error.message : "Gagal logout admin.",
      },
      { status: 500 },
    );
  }
}