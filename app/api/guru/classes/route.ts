import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  getTeacherSessionByCookie,
  TEACHER_SESSION_COOKIE,
} from "@/lib/modules/auth/teacher-auth-repository";
import { listGuruClasses } from "@/lib/modules/guru/guru-class-repository";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(TEACHER_SESSION_COOKIE)?.value;

    const sessionResult = await getTeacherSessionByCookie(cookieValue);

    if (!sessionResult.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: sessionResult.message || "Session guru tidak ditemukan.",
        },
        { status: 401 }
      );
    }

    const profile = sessionResult.profile;

    const result = await listGuruClasses({
      teacherId: String(profile.teacherId || "").trim(),
      teacherName: String(profile.fullName || "").trim(),
      username: String(profile.username || "").trim(),
    });

    return NextResponse.json({
      ok: true,
      source: result.source,
      items: result.items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal memuat daftar kelas guru",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}