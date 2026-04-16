import { NextResponse } from "next/server";
import { submitSessionReport } from "@/lib/modules/session-reports/session-report-repository";
import type {
  SessionReportRecord,
  SessionStudentReportRecord,
} from "@/types/session-report";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      report: Omit<
        SessionReportRecord,
        | "reportDeadlineAt"
        | "reportDisciplineStatus"
        | "reportDelayHours"
        | "totalStudentsReported"
        | "totalStudentsPresent"
        | "totalStudentsAbsent"
        | "totalPresentNoSetoran"
        | "honorEligible"
        | "honorUnitCount"
        | "createdAt"
        | "updatedAt"
      >;
      students: SessionStudentReportRecord[];
    };

    if (!payload?.report?.classId) {
      return NextResponse.json(
        {
          ok: false,
          message: "classId wajib diisi.",
        },
        { status: 400 },
      );
    }

    if (!payload?.report?.scheduledDate) {
      return NextResponse.json(
        {
          ok: false,
          message: "Tanggal sesi wajib diisi.",
        },
        { status: 400 },
      );
    }

    if (!Array.isArray(payload.students) || payload.students.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Daftar siswa laporan wajib ada minimal 1.",
        },
        { status: 400 },
      );
    }

    const result = await submitSessionReport(payload);

    return NextResponse.json({
      ok: true,
      mode: result.mode,
      data: result.data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Gagal submit session report",
      },
      { status: 500 },
    );
  }
}