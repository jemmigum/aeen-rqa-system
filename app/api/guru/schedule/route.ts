import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";

function clean(value: unknown) {
  return String(value || "").trim();
}

async function resolveGuruSession(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie") || "";
  const origin =
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const response = await fetch(`${origin}/api/auth/guru/me`, {
    method: "GET",
    cache: "no-store",
    headers: {
      cookie: cookieHeader,
      "Content-Type": "application/json",
    },
  });

  const json = (await response.json()) as {
    ok?: boolean;
    profile?: {
      teacherId?: string;
      fullName?: string;
      username?: string;
    };
    message?: string;
  };

  if (!response.ok || !json.ok || !json.profile?.teacherId) {
    throw new Error(json.message || "Session guru tidak ditemukan.");
  }

  return json.profile;
}

export async function GET(request: NextRequest) {
  try {
    if (!isAdminConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          message: "Firestore admin belum terkonfigurasi.",
        },
        { status: 500 }
      );
    }

    const session = await resolveGuruSession(request);
    const assignmentsRef = getServerCollectionRef(
      "studentScheduleAssignments",
      DEFAULT_TENANT_ID
    );

    if (!assignmentsRef) {
      return NextResponse.json(
        {
          ok: false,
          message: "Collection jadwal siswa tidak ditemukan.",
        },
        { status: 500 }
      );
    }

    const snapshot = await assignmentsRef
      .where("teacherId", "==", session.teacherId)
      .where("isActive", "==", true)
      .limit(500)
      .get();

    const items = snapshot.docs
      .map((doc) => {
        const data = (doc.data() || {}) as Record<string, unknown>;
        return {
          id: clean(data.id || doc.id),
          studentId: clean(data.studentId),
          studentName: clean(data.studentName),
          teacherId: clean(data.teacherId),
          teacherName: clean(data.teacherName),
          program: clean(data.program),
          slotIndex: Number(data.slotIndex || 0),
          day: clean(data.day),
          time: clean(data.time),
          zoomLink: clean(data.zoomLink),
        };
      })
      .filter((item) => item.studentId && item.day && item.time)
      .sort((a, b) => {
        const dayOrder = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
        const dayCompare =
          dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day);

        if (dayCompare !== 0) return dayCompare;
        return a.time.localeCompare(b.time, "id");
      });

    const groupedMap = new Map<
      string,
      {
        day: string;
        time: string;
        title: string;
        subtitle: string;
        tone: "default" | "warning" | "success";
      }
    >();

    items.forEach((item) => {
      const key = `${item.day}|${item.time}|${item.program}`;
      const existing = groupedMap.get(key);

      if (!existing) {
        groupedMap.set(key, {
          day: item.day,
          time: item.time,
          title: `${item.program} ${item.day}`,
          subtitle: `1 siswa`,
          tone: item.program === "OSHA" ? "warning" : "default",
        });
        return;
      }

      const currentCount = Number(existing.subtitle.replace(/[^0-9]/g, "") || "1") + 1;
      existing.subtitle = `${currentCount} siswa`;
      groupedMap.set(key, existing);
    });

    const groupedSlots = Array.from(groupedMap.values());

    return NextResponse.json({
      ok: true,
      data: {
        teacherId: session.teacherId,
        teacherName: clean(session.fullName),
        totalAssignments: items.length,
        totalSlots: groupedSlots.length,
        slots: groupedSlots,
        students: items,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal memuat jadwal guru.",
      },
      { status: 500 }
    );
  }
}