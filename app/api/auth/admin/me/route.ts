import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  getAdminSessionByCookie,
} from "@/lib/modules/auth/admin-auth-repository";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

    const result = await getAdminSessionByCookie(cookieValue);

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
            : "Gagal membaca session admin.",
      },
      { status: 500 },
    );
  }
}