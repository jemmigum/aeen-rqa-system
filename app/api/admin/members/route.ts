import { NextResponse } from "next/server";
import { listMembers } from "@/lib/modules/members/member-repository";

export async function GET() {
  try {
    const result = await listMembers();

    return NextResponse.json({
      ok: true,
      items: result.items,
      summary: result.summary,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil data members.",
      },
      { status: 500 },
    );
  }
}