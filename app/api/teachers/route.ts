import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, isAdminConfigured } from "@/lib/firebase/admin";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type SaveTeacherPayload = {
  id?: string;
  teacherName?: string;
  teacherCode?: string;
  zoomLink?: string;
  zoomMeetingId?: string;
  zoomPasscode?: string;
  availableDays?: string[];
  availableTimes?: string[];
  isActive?: boolean;
};

function cleanText(value: unknown) {
  return String(value || "").trim();
}

function slugify(value: string) {
  return cleanText(value)
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function stripTeacherTitle(value: string) {
  return cleanText(value)
    .replace(/^(ustadzah|ustadz|ust\.?|ustazah|ustaz)\s+/i, "")
    .trim();
}

function normalizeTeacherId(value: string) {
  const cleaned = slugify(value);
  if (!cleaned) return "";
  return cleaned.startsWith("teacher-") ? cleaned : `teacher-${cleaned}`;
}

function normalizeDayArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => cleanText(item)).filter(Boolean))];
}

function normalizeTimeValue(value: unknown) {
  return cleanText(value).replace(":", ".");
}

function normalizeTimeArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map((item) => normalizeTimeValue(item)).filter(Boolean))].sort(
    (a, b) => {
      const [ah, am] = a.split(".").map(Number);
      const [bh, bm] = b.split(".").map(Number);
      return ah * 60 + am - (bh * 60 + bm);
    }
  );
}

function buildSlotDocId(teacherId: string, day: string, time: string) {
  const safeDay = slugify(day);
  const safeTime = time.replace(".", "-");
  return `${teacherId}__${safeDay}__${safeTime}`;
}

function buildUsernameCandidate(teacherId: string, teacherName: string) {
  const fromTeacherId = teacherId.replace(/^teacher-/, "");
  const primary = slugify(fromTeacherId);
  if (primary) return primary;

  const fromName = slugify(stripTeacherTitle(teacherName)).replace(/-/g, "");
  if (fromName) return fromName;

  return "teacher";
}

async function findExistingUserIdByTeacherIdentity(params: {
  db: FirebaseFirestore.Firestore;
  usersRef: FirebaseFirestore.CollectionReference;
  teacherName: string;
  teacherCode: string;
  teacherId: string;
}) {
  const { db, usersRef, teacherName, teacherCode, teacherId } = params;

  const explicitUserRef = db.doc(`tenants/${TENANT_ID}/users/${teacherId}`);
  const explicitUserSnap = await explicitUserRef.get();
  if (explicitUserSnap.exists) return explicitUserSnap.id;

  const byFullNameSnap = await usersRef
    .where("role", "==", "teacher")
    .where("fullName", "==", teacherName)
    .limit(1)
    .get();

  if (!byFullNameSnap.empty) {
    return byFullNameSnap.docs[0].id;
  }

  if (teacherCode) {
    const byUsernameSnap = await usersRef
      .where("role", "==", "teacher")
      .where("username", "==", teacherCode.toLowerCase())
      .limit(1)
      .get();

    if (!byUsernameSnap.empty) {
      return byUsernameSnap.docs[0].id;
    }
  }

  return null;
}

async function getNextTeacherUserId(
  usersRef: FirebaseFirestore.CollectionReference
) {
  const snap = await usersRef.where("role", "==", "teacher").get();

  let maxNumber = 0;

  snap.docs.forEach((docSnap) => {
    const rawId = cleanText(docSnap.id);
    const match = rawId.match(/^TCH-(\d+)$/i);
    if (!match) return;
    const number = Number(match[1]);
    if (Number.isFinite(number) && number > maxNumber) {
      maxNumber = number;
    }
  });

  return `TCH-${String(maxNumber + 1).padStart(3, "0")}`;
}

async function getUniqueUsername(params: {
  usersRef: FirebaseFirestore.CollectionReference;
  preferred: string;
  currentUserId?: string | null;
}) {
  const { usersRef, preferred, currentUserId } = params;
  const base = cleanText(preferred) || "teacher";

  let candidate = base;
  let counter = 1;

  while (true) {
    const snap = await usersRef.where("username", "==", candidate).limit(5).get();

    const conflict = snap.docs.find((doc) => doc.id !== currentUserId);
    if (!conflict) {
      return candidate;
    }

    counter += 1;
    candidate = `${base}${counter}`;
  }
}

export async function GET() {
  try {
    if (!isAdminConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          source: "firestore",
          items: [],
          message: "Firestore admin belum terkonfigurasi.",
        },
        { status: 500 }
      );
    }

    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        {
          ok: false,
          source: "firestore",
          items: [],
          message: "Firestore admin tidak tersedia.",
        },
        { status: 500 }
      );
    }

    const teachersRef = db.collection(`tenants/${TENANT_ID}/teachers`);
    const snap = await teachersRef.get();

    const items = snap.docs
      .map((docSnap) => {
        const data = docSnap.data() || {};
        return {
          id: cleanText(data.id || docSnap.id),
          teacherName: cleanText(data.teacherName),
          teacherCode: cleanText(data.teacherCode).toUpperCase(),
          teacherUserId: cleanText(data.teacherUserId),
          username: cleanText(data.username),
          zoomLink: cleanText(data.zoomLink),
          zoomMeetingId: cleanText(data.zoomMeetingId),
          zoomPasscode: cleanText(data.zoomPasscode),
          availableDays: normalizeDayArray(data.availableDays),
          availableTimes: normalizeTimeArray(data.availableTimes),
          isActive: typeof data.isActive === "boolean" ? data.isActive : true,
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      })
      .filter((item) => item.id && item.teacherName)
      .sort((a, b) =>
        a.teacherName.localeCompare(b.teacherName, "id", {
          sensitivity: "base",
        })
      );

    return NextResponse.json({
      ok: true,
      source: "firestore",
      items,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        source: "firestore",
        items: [],
        message:
          error instanceof Error ? error.message : "Gagal memuat data guru.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const db = getAdminDb();
    if (!db) {
      return NextResponse.json(
        {
          ok: false,
          message: "Firestore admin tidak tersedia.",
        },
        { status: 500 }
      );
    }

    const body = (await request.json()) as SaveTeacherPayload;

    const teacherName = cleanText(body.teacherName);
    const teacherCode = cleanText(body.teacherCode).toUpperCase();
    const teacherId =
      normalizeTeacherId(body.id || "") ||
      normalizeTeacherId(stripTeacherTitle(teacherName));
    const zoomLink = cleanText(body.zoomLink);
    const zoomMeetingId = cleanText(body.zoomMeetingId);
    const zoomPasscode = cleanText(body.zoomPasscode);
    const availableDays = normalizeDayArray(body.availableDays);
    const availableTimes = normalizeTimeArray(body.availableTimes);
    const isActive = typeof body.isActive === "boolean" ? body.isActive : true;

    if (!teacherName) {
      return NextResponse.json(
        {
          ok: false,
          message: "Nama guru wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (!teacherId) {
      return NextResponse.json(
        {
          ok: false,
          message: "ID guru wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (!teacherCode) {
      return NextResponse.json(
        {
          ok: false,
          message: "Kode guru wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (availableDays.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Pilih minimal 1 hari aktif.",
        },
        { status: 400 }
      );
    }

    if (availableTimes.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "Pilih minimal 1 jam aktif.",
        },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    const teacherRef = db.doc(`tenants/${TENANT_ID}/teachers/${teacherId}`);
    const teachersRef = db.collection(`tenants/${TENANT_ID}/teachers`);
    const usersRef = db.collection(`tenants/${TENANT_ID}/users`);
    const slotsRef = db.collection(`tenants/${TENANT_ID}/teacherTeachingSlots`);

    const teacherSnap = await teacherRef.get();
    const existingTeacherData = teacherSnap.exists ? teacherSnap.data() || {} : {};
    const isCreate = !teacherSnap.exists;

    let teacherUserId = cleanText(existingTeacherData.teacherUserId);
    if (!teacherUserId) {
      teacherUserId =
        (await findExistingUserIdByTeacherIdentity({
          db,
          usersRef,
          teacherName,
          teacherCode,
          teacherId,
        })) || "";
    }

    if (!teacherUserId) {
      teacherUserId = await getNextTeacherUserId(usersRef);
    }

    const usernameBase = buildUsernameCandidate(teacherId, teacherName);
    const username = await getUniqueUsername({
      usersRef,
      preferred: usernameBase,
      currentUserId: teacherUserId,
    });

    const userRef = db.doc(`tenants/${TENANT_ID}/users/${teacherUserId}`);
    const userSnap = await userRef.get();
    const isUserCreate = !userSnap.exists;

    const slotPairs = availableDays.flatMap((day) =>
      availableTimes.map((time) => ({
        day,
        time,
        label: `${day} • ${time}`,
        docId: buildSlotDocId(teacherId, day, time),
      }))
    );

    const batch = db.batch();

    batch.set(
      teacherRef,
      {
        id: teacherId,
        teacherId,
        teacherName,
        teacherCode,
        teacherUserId,
        username,
        zoomLink,
        zoomMeetingId,
        zoomPasscode,
        availableDays,
        availableTimes,
        isActive,
        updatedBy: "admin-dashboard",
        updatedAt: nowIso,
        ...(isCreate ? { createdAt: nowIso } : {}),
      },
      { merge: true }
    );

    batch.set(
      userRef,
      {
        id: teacherUserId,
        fullName: teacherName,
        username,
        role: "teacher",
        isActive,
        teacherId,
        teacherCode,
        updatedAt: nowIso,
        ...(isUserCreate ? { createdAt: nowIso, password: "123456" } : {}),
      },
      { merge: true }
    );

    const summaryRef = slotsRef.doc(teacherId);
    batch.set(
      summaryRef,
      {
        id: teacherId,
        teacherId,
        teacherUserId,
        teacherName,
        teacherCode,
        username,
        docType: "summary",
        isActive,
        availableDays,
        availableTimes,
        slotCount: slotPairs.length,
        slots: slotPairs.map((slot) => ({
          day: slot.day,
          time: slot.time,
          label: slot.label,
          isActive,
        })),
        updatedBy: "admin-dashboard",
        updatedAt: nowIso,
        ...(isCreate ? { createdAt: nowIso } : {}),
      },
      { merge: true }
    );

    const existingSlotSnap = await slotsRef
      .where("teacherId", "==", teacherId)
      .get();

    existingSlotSnap.docs.forEach((docSnap) => {
      if (docSnap.id === teacherId) return;

      batch.set(
        docSnap.ref,
        {
          isActive: false,
          updatedBy: "admin-dashboard",
          updatedAt: nowIso,
        },
        { merge: true }
      );
    });

    slotPairs.forEach((slot) => {
      const slotRef = slotsRef.doc(slot.docId);
      batch.set(
        slotRef,
        {
          id: slot.docId,
          docType: "slot",
          teacherId,
          teacherUserId,
          teacherName,
          teacherCode,
          username,
          day: slot.day,
          time: slot.time,
          label: slot.label,
          isActive,
          updatedBy: "admin-dashboard",
          updatedAt: nowIso,
          ...(isCreate ? { createdAt: nowIso } : {}),
        },
        { merge: true }
      );
    });

    await batch.commit();

    return NextResponse.json({
      ok: true,
      message: isCreate
        ? `Guru ${teacherName} berhasil ditambahkan dan akun users disinkronkan.`
        : `Data guru ${teacherName} berhasil diperbarui dan users disinkronkan.`,
      data: {
        id: teacherId,
        teacherId,
        teacherUserId,
        username,
        teacherName,
        teacherCode,
        zoomLink,
        zoomMeetingId,
        zoomPasscode,
        availableDays,
        availableTimes,
        isActive,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan data guru.",
      },
      { status: 500 }
    );
  }
}