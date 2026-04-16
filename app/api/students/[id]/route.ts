import { NextResponse, type NextRequest } from "next/server";
import {
  getStudentDetailBundle,
  getStudentById,
  upsertStudent,
} from "@/lib/modules/students/student-repository";
import { isAdminConfigured } from "@/lib/firebase/admin";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student ID tidak ditemukan",
        },
        { status: 400 }
      );
    }

    const data = await getStudentDetailBundle(id);

    if (!data) {
      return NextResponse.json(
        {
          ok: false,
          message: "Data siswa tidak ditemukan",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      source: isAdminConfigured() ? "firestore" : "mock",
      data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "Gagal mengambil detail siswa",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Student ID tidak ditemukan.",
        },
        { status: 400 }
      );
    }

    const existing = await getStudentById(id);

    if (!existing) {
      return NextResponse.json(
        {
          ok: false,
          message: "Data siswa tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    const payload = {
      ...existing,
      id: existing.id || id,
      isDeleted: true,
      deletedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await upsertStudent(payload);

    return NextResponse.json({
      ok: true,
      message: "Siswa berhasil dihapus dari daftar aktif.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menghapus siswa.",
      },
      { status: 500 }
    );
  }
}