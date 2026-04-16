import { NextResponse } from "next/server";
import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { v4 as uuidv4 } from "uuid";

export async function POST() {
  const ref = getServerCollectionRef("reminder_queue");
  if (!ref) throw new Error("DB not ready");

  let total = 0;

  for (let i = 0; i < 10; i++) {
    await ref.doc(uuidv4()).set({
      userId: "user-" + i,
      type: "class",
      message: "Kelas akan dimulai",
      scheduledAt: new Date().toISOString(),
      status: "pending",
      retryCount: 0,
    });

    total++;
  }

  return NextResponse.json({
    ok: true,
    total,
  });
}