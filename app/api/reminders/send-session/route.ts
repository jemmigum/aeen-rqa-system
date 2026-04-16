import { NextRequest, NextResponse } from "next/server";
import { buildReminderMessage } from "@/lib/modules/reminders/reminder-composer";
import { sendWhatsAppMessage } from "@/lib/modules/reminders/reminder-dispatcher";

export async function POST(req: NextRequest) {
  const body = await req.json();

  const message = buildReminderMessage({
    studentName: body.studentName,
    className: body.className,
    time: body.time,
    zoomLink: body.zoomLink,
  });

  await sendWhatsAppMessage(body.phone, message);

  return NextResponse.json({ ok: true });
}