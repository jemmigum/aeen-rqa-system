import { NextResponse, type NextRequest } from "next/server";
import { getStorage } from "firebase-admin/storage";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerDocRef } from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import {
  getStudentSessionByCookie,
  STUDENT_SESSION_COOKIE,
} from "@/lib/modules/auth/student-auth-repository";
import { cookies } from "next/headers";

function normalizeTimeValue(value: unknown) {
  return String(value || "")
    .trim()
    .replace(":", ".")
    .replace(/\s+/g, "");
}

function clean(value: unknown) {
  return String(value || "").trim();
}

function normalizePhone(value: unknown) {
  const raw = clean(value);
  if (!raw) return "";

  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }

  if (digits.startsWith("62")) {
    return digits;
  }

  return digits;
}

function normalizePhotoUrl(value: unknown) {
  const text = clean(value);
  if (!text) return "";

  if (/^https?:\/\//i.test(text) || text.startsWith("/")) {
    return text;
  }

  return "";
}

async function resolveStudentSession() {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(STUDENT_SESSION_COOKIE)?.value;
  return getStudentSessionByCookie(cookieValue);
}

function getStorageBucketName() {
  return (
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    ""
  );
}

function buildDownloadUrl(bucketName: string, objectPath: string, token: string) {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(
    objectPath,
  )}?alt=media&token=${token}`;
}

async function getStudentRefOrError(id: string) {
  if (!id) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          message: "Student ID tidak ditemukan.",
        },
        { status: 400 },
      ),
      studentRef: null,
    };
  }

  if (!isAdminConfigured()) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          message: "Firestore admin belum terkonfigurasi.",
        },
        { status: 500 },
      ),
      studentRef: null,
    };
  }

  const studentRef = getServerDocRef("students", id, DEFAULT_TENANT_ID);

  if (!studentRef) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          message: "Referensi dokumen siswa tidak ditemukan.",
        },
        { status: 500 },
      ),
      studentRef: null,
    };
  }

  const snap = await studentRef.get();

  if (!snap.exists) {
    return {
      error: NextResponse.json(
        {
          ok: false,
          message: "Data siswa tidak ditemukan.",
        },
        { status: 404 },
      ),
      studentRef: null,
    };
  }

  return { error: null, studentRef, snap };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const result = await getStudentRefOrError(id);

    if (result.error || !result.studentRef || !result.snap) {
      return result.error!;
    }

    const data = result.snap.data() as Record<string, unknown>;

    return NextResponse.json({
      ok: true,
      data: {
        id,
        fullName: clean(data.fullName),
        phone: clean(data.phone),
        email: clean(data.email),
        city: clean(data.city),
        className: clean(data.className),
        preferredDay: clean(data.preferredDay),
        preferredTime: clean(data.preferredTime),
        parentName: clean(data.parentName),
        gender: clean(data.gender),
        program: clean(data.program),
        startDate: clean(data.startDate),
        memberStatus: clean(data.memberStatus),
        billingStatus: clean(data.billingStatus),
        accessTier: clean(data.accessTier),
        photoUrl: normalizePhotoUrl(data.photoUrl),
        photoPath: clean(data.photoPath),
        photoUpdatedAt: clean(data.photoUpdatedAt),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengambil biodata siswa.",
      },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const result = await getStudentRefOrError(id);

    if (result.error || !result.studentRef) {
      return result.error!;
    }

    const sessionResult = await resolveStudentSession();

    if (!sessionResult.ok) {
      return NextResponse.json(
        {
          ok: false,
          message: sessionResult.message,
        },
        { status: 401 },
      );
    }

    if (sessionResult.profile.studentId !== id) {
      return NextResponse.json(
        {
          ok: false,
          message: "Anda tidak berhak mengubah profil siswa ini.",
        },
        { status: 403 },
      );
    }

    const bucketName = getStorageBucketName();
    if (!bucketName) {
      return NextResponse.json(
        {
          ok: false,
          message:
            "Storage bucket belum dikonfigurasi. Isi FIREBASE_STORAGE_BUCKET atau NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET.",
        },
        { status: 500 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          ok: false,
          message: "File foto tidak ditemukan.",
        },
        { status: 400 },
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Format foto harus JPG, PNG, atau WebP.",
        },
        { status: 400 },
      );
    }

    if (file.size <= 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "File foto kosong.",
        },
        { status: 400 },
      );
    }

    if (file.size > 1_500_000) {
      return NextResponse.json(
        {
          ok: false,
          message: "Ukuran foto terlalu besar. Maksimal 1.5 MB setelah kompres.",
        },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const objectPath = `students/${id}/profile.jpg`;
    const downloadToken = crypto.randomUUID();

    const bucket = getStorage().bucket(bucketName);
    const storageFile = bucket.file(objectPath);

    await storageFile.save(buffer, {
      resumable: false,
      contentType: "image/jpeg",
      metadata: {
        contentType: "image/jpeg",
        cacheControl: "public, max-age=3600",
        metadata: {
          firebaseStorageDownloadTokens: downloadToken,
        },
      },
    });

    const photoUrl = buildDownloadUrl(bucketName, objectPath, downloadToken);
    const now = new Date().toISOString();

    await result.studentRef.set(
      {
        photoUrl,
        photoPath: objectPath,
        photoUpdatedAt: now,
        updatedAt: now,
        updatedBy: "student-photo-upload",
      },
      { merge: true },
    );

    return NextResponse.json({
      ok: true,
      message: "Foto profil berhasil diunggah.",
      data: {
        photoUrl,
        photoPath: objectPath,
        photoUpdatedAt: now,
      },
    });
  } catch (error) {
    console.error("POST /api/students/[id]/profile error:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengunggah foto profil.",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const result = await getStudentRefOrError(id);

    if (result.error || !result.studentRef) {
      return result.error!;
    }

    const body = (await request.json()) as {
      fullName?: string;
      phone?: string;
      email?: string;
      city?: string;
      className?: string;
      preferredDay?: string;
      preferredTime?: string;
      parentName?: string;
      gender?: string;
      program?: string;
      startDate?: string;
      photoUrl?: string;
      mode?: "admin" | "student";
    };

    const isStudentMode = body.mode === "student";

    if (isStudentMode) {
      const sessionResult = await resolveStudentSession();

      if (!sessionResult.ok) {
        return NextResponse.json(
          {
            ok: false,
            message: sessionResult.message,
          },
          { status: 401 },
        );
      }

      if (sessionResult.profile.studentId !== id) {
        return NextResponse.json(
          {
            ok: false,
            message: "Anda tidak berhak mengubah profil siswa ini.",
          },
          { status: 403 },
        );
      }

      const payload = {
        fullName: clean(body.fullName),
        phone: normalizePhone(body.phone),
        email: clean(body.email),
        city: clean(body.city),
        parentName: clean(body.parentName),
        gender: clean(body.gender),
        photoUrl: normalizePhotoUrl(body.photoUrl),
        updatedAt: new Date().toISOString(),
        updatedBy: "student-self-service",
      };

      if (!payload.fullName) {
        return NextResponse.json(
          {
            ok: false,
            message: "Nama siswa wajib diisi.",
          },
          { status: 400 },
        );
      }

      await result.studentRef.set(payload, { merge: true });

      return NextResponse.json({
        ok: true,
        message: "Profil siswa berhasil disimpan.",
        data: {
          id,
          ...payload,
        },
      });
    }

    const payload = {
      fullName: clean(body.fullName),
      phone: normalizePhone(body.phone),
      email: clean(body.email),
      city: clean(body.city),
      className: clean(body.className),
      preferredDay: clean(body.preferredDay),
      preferredTime: normalizeTimeValue(body.preferredTime),
      parentName: clean(body.parentName),
      gender: clean(body.gender),
      program: clean(body.program),
      startDate: clean(body.startDate),
      photoUrl: normalizePhotoUrl(body.photoUrl),
      updatedAt: new Date().toISOString(),
      updatedBy: "admin",
    };

    if (!payload.fullName) {
      return NextResponse.json(
        {
          ok: false,
          message: "Nama siswa wajib diisi.",
        },
        { status: 400 },
      );
    }

    await result.studentRef.set(payload, { merge: true });

    return NextResponse.json({
      ok: true,
      message: "Biodata siswa berhasil disimpan.",
      data: {
        id,
        ...payload,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal menyimpan biodata siswa.",
      },
      { status: 500 },
    );
  }
}