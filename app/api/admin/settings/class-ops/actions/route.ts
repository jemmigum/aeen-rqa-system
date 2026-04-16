import { NextResponse } from "next/server";
import {
  createClassOpsActionLog,
  listClassOpsActionLogs,
} from "@/lib/modules/admin-settings-cms/repository";

export async function GET() {
  try {
    const items = await listClassOpsActionLogs();

    return NextResponse.json({
      ok: true,
      items,
      total: items.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal memuat class ops action logs",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      actionType?: "regroup" | "merge" | "split";
      sourceClassId?: string;
      sourceClassName?: string;
      targetClassId?: string;
      targetClassName?: string;
      mode?: "simulation" | "execute";
      note?: string;
      status?: "queued" | "reviewed" | "done";
    };

    const data = await createClassOpsActionLog({
      actionType:
        body.actionType === "regroup" || body.actionType === "split"
          ? body.actionType
          : "merge",
      sourceClassId: body.sourceClassId ?? "",
      sourceClassName: body.sourceClassName ?? "",
      targetClassId: body.targetClassId ?? "",
      targetClassName: body.targetClassName ?? "",
      mode: body.mode === "execute" ? "execute" : "simulation",
      note: body.note ?? "",
      status: body.status ?? "queued",
    });

    return NextResponse.json({
      ok: true,
      data,
      message: "Class ops action berhasil dicatat",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal membuat class ops action",
      },
      { status: 500 }
    );
  }
}