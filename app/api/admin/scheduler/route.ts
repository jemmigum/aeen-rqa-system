import { NextResponse } from "next/server";
import { listScheduleRules } from "@/lib/modules/scheduler-admin/scheduler-admin-repository";

export async function GET() {
  const rules = await listScheduleRules();
  return NextResponse.json({ ok: true, rules });
}