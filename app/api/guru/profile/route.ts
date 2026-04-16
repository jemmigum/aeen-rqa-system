import { NextResponse, type NextRequest } from "next/server";
import { getStorage } from "firebase-admin/storage";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getServerDocRef } from "@/lib/firestore/server-collections";
import { getAdminDb, isAdminConfigured } from "@/lib/firebase/admin";

function clean(value: unknown) {
  return String(value || "").trim();
}

function normalizePhotoUrl(value: unknown) {
  const text = clean(value);
  if (!text) return "";

  if (/^https?:\/\//i.test(text) || text.startsWith("/")) {
    return text;
  }

  return "";
}

function normalizeNumber(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

function getStorageBucketName() {
  return (
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    ""
  ).trim();
}

function buildDownloadUrl(bucketName: string, objectPath: string, token: string) {
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(
    objectPath
  )}?alt=media&token=${token}`;
}

async function resolveTeacherProfile(request: NextRequest) {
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
      teacherId: string;
      username: string;
      fullName: string;
      role: string;
    };
    message?: string;
  };

  if (!response.ok || !json.ok || !json.profile?.teacherId) {
    throw new Error(json.message || "Session guru tidak ditemukan.");
  }

  return json.profile;
}

async function resolveTeacherAndUserRefs(request: NextRequest) {
  const session = await resolveTeacherProfile(request);

  const db = getAdminDb();
  if (!db) {
    throw new Error("Firestore admin tidak tersedia.");
  }

  const usersRef = db.collection(`tenants/${DEFAULT_TENANT_ID}/users`);
  const teachersRef = db.collection(`tenants/${DEFAULT_TENANT_ID}/teachers`);

  let teacherUserId = clean(session.teacherId);
  let userSnap:
    | FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>
    | null = null;

  if (teacherUserId) {
    const candidateUserSnap = await usersRef.doc(teacherUserId).get();
    if (candidateUserSnap.exists) {
      userSnap = candidateUserSnap;
    }
  }

  if (!userSnap && session.username) {
    const byUsername = await usersRef
      .where("username", "==", clean(session.username))
      .where("role", "==", "teacher")
      .limit(1)
      .get();

    if (!byUsername.empty) {
      userSnap = byUsername.docs[0];
      teacherUserId = userSnap.id;
    }
  }

  const userData =
    userSnap && userSnap.exists
      ? ((userSnap.data() as Record<string, unknown>) ?? {})
      : {};

  let resolvedTeacherDocId = clean(userData.teacherId);

  if (!resolvedTeacherDocId) {
    const byTeacherUserId = await teachersRef
      .where("teacherUserId", "==", teacherUserId)
      .limit(1)
      .get();

    if (!byTeacherUserId.empty) {
      resolvedTeacherDocId = byTeacherUserId.docs[0].id;
    }
  }

  if (!resolvedTeacherDocId && session.username) {
    const byUsernameInTeachers = await teachersRef
      .where("username", "==", clean(session.username))
      .limit(1)
      .get();

    if (!byUsernameInTeachers.empty) {
      resolvedTeacherDocId = byUsernameInTeachers.docs[0].id;
    }
  }

  if (!resolvedTeacherDocId) {
    const sessionTeacherId = clean(session.teacherId);
    if (sessionTeacherId.startsWith("teacher-")) {
      resolvedTeacherDocId = sessionTeacherId;
    }
  }

  if (!resolvedTeacherDocId) {
    throw new Error("Teacher profile operasional tidak ditemukan.");
  }

  const teacherRef = getServerDocRef(
    "teachers",
    resolvedTeacherDocId,
    DEFAULT_TENANT_ID
  );

  if (!teacherRef) {
    throw new Error("Referensi dokumen guru tidak ditemukan.");
  }

  const teacherSnap = await teacherRef.get();
  const teacherData = teacherSnap.exists
    ? ((teacherSnap.data() as Record<string, unknown>) ?? {})
    : {};

  return {
    session,
    db,
    usersRef,
    userRef: teacherUserId ? usersRef.doc(teacherUserId) : null,
    userData,
    teacherUserId,
    teacherRef,
    teacherSnap,
    teacherData,
    resolvedTeacherDocId,
  };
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

    const {
      session,
      teacherSnap,
      teacherData,
      teacherUserId,
      userData,
      resolvedTeacherDocId,
    } = await resolveTeacherAndUserRefs(request);

    const data = teacherSnap.exists
      ? ((teacherSnap.data() as Record<string, unknown>) ?? {})
      : teacherData;

    return NextResponse.json({
      ok: true,
      data: {
        teacherId: resolvedTeacherDocId,
        teacherUserId,
        username:
          clean(userData.username) ||
          clean(data.username) ||
          clean(session.username),
        fullName:
          clean(data.fullName) ||
          clean(data.teacherName) ||
          clean(userData.fullName) ||
          clean(session.fullName),
        role: clean(session.role) || clean(userData.role) || "guru",
        photoUrl: normalizePhotoUrl(data.photoUrl),
        totalHafalan: normalizeNumber(data.totalHafalan),
        lastSetoranPlace: clean(data.lastSetoranPlace),
        bio: clean(data.bio),
        updatedAt: clean(data.updatedAt),
        hasPassword: Boolean(clean(userData.password)),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal mengambil profil guru.",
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

    const { session, teacherRef, resolvedTeacherDocId } =
      await resolveTeacherAndUserRefs(request);

    const bucketName = getStorageBucketName();

    if (!bucketName) {
      return NextResponse.json(
        {
          ok: false,
          message: "Storage bucket belum dikonfigurasi.",
        },
        { status: 500 }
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
        { status: 400 }
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          message: "Format foto harus JPG, PNG, atau WebP.",
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > 1_500_000) {
      return NextResponse.json(
        {
          ok: false,
          message: "Ukuran foto tidak valid. Maksimal 1.5 MB setelah kompres.",
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const objectPath = `teachers/${resolvedTeacherDocId}/profile.jpg`;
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

    await teacherRef.set(
      {
        id: resolvedTeacherDocId,
        teacherId: resolvedTeacherDocId,
        username: clean(session.username),
        role: clean(session.role || "guru"),
        fullName: clean(session.fullName),
        photoUrl,
        updatedAt: now,
        updatedBy: "teacher-photo-upload",
      },
      { merge: true }
    );

    return NextResponse.json({
      ok: true,
      message: "Foto profil guru berhasil diunggah.",
      data: {
        photoUrl,
        photoPath: objectPath,
        updatedAt: now,
      },
    });
  } catch (error) {
    console.error("POST /api/guru/profile error:", error);

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "Gagal mengunggah foto profil guru.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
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

    const {
      session,
      teacherRef,
      teacherData,
      userRef,
      userData,
      teacherUserId,
      resolvedTeacherDocId,
    } = await resolveTeacherAndUserRefs(request);

    const body = (await request.json()) as {
      fullName?: string;
      photoUrl?: string;
      totalHafalan?: number;
      lastSetoranPlace?: string;
      bio?: string;
      currentPassword?: string;
      newPassword?: string;
      confirmNewPassword?: string;
    };

    const currentPassword = clean(body.currentPassword);
    const newPassword = clean(body.newPassword);
    const confirmNewPassword = clean(body.confirmNewPassword);

    const wantsPasswordChange =
      Boolean(currentPassword) || Boolean(newPassword) || Boolean(confirmNewPassword);

    if (wantsPasswordChange) {
      if (!teacherUserId || !userRef) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Akun login guru belum terhubung ke users. Sinkronkan dulu dari master guru.",
          },
          { status: 400 }
        );
      }

      const storedPassword = clean(userData.password);

      if (!storedPassword) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Password akun guru belum tersedia di users. Silakan set manual dulu di data user.",
          },
          { status: 400 }
        );
      }

      if (!currentPassword || !newPassword || !confirmNewPassword) {
        return NextResponse.json(
          {
            ok: false,
            message:
              "Password lama, password baru, dan konfirmasi password wajib diisi.",
          },
          { status: 400 }
        );
      }

      if (currentPassword !== storedPassword) {
        return NextResponse.json(
          {
            ok: false,
            message: "Password lama tidak cocok.",
          },
          { status: 400 }
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          {
            ok: false,
            message: "Password baru minimal 6 karakter.",
          },
          { status: 400 }
        );
      }

      if (newPassword !== confirmNewPassword) {
        return NextResponse.json(
          {
            ok: false,
            message: "Konfirmasi password baru tidak cocok.",
          },
          { status: 400 }
        );
      }

      if (newPassword === currentPassword) {
        return NextResponse.json(
          {
            ok: false,
            message: "Password baru harus berbeda dari password lama.",
          },
          { status: 400 }
        );
      }

      const now = new Date().toISOString();

      await userRef.set(
        {
          id: teacherUserId,
          teacherId: resolvedTeacherDocId,
          username: clean(userData.username) || clean(session.username),
          fullName:
            clean(userData.fullName) ||
            clean(teacherData.fullName) ||
            clean(session.fullName),
          role: "teacher",
          password: newPassword,
          updatedAt: now,
          updatedBy: "teacher-change-password",
        },
        { merge: true }
      );

      return NextResponse.json({
        ok: true,
        message: "Password berhasil diganti.",
        data: {
          teacherId: resolvedTeacherDocId,
          teacherUserId,
          updatedAt: now,
        },
      });
    }

    const payload = {
      id: resolvedTeacherDocId,
      teacherId: resolvedTeacherDocId,
      teacherUserId: clean(teacherData.teacherUserId) || teacherUserId,
      username: clean(session.username),
      role: clean(session.role || "guru"),
      fullName: clean(body.fullName) || clean(session.fullName),
      photoUrl: normalizePhotoUrl(body.photoUrl),
      totalHafalan: normalizeNumber(body.totalHafalan),
      lastSetoranPlace: clean(body.lastSetoranPlace),
      bio: clean(body.bio),
      updatedAt: new Date().toISOString(),
      updatedBy: "teacher-self-service",
    };

    if (!payload.fullName) {
      return NextResponse.json(
        {
          ok: false,
          message: "Nama guru wajib diisi.",
        },
        { status: 400 }
      );
    }

    await teacherRef.set(payload, { merge: true });

    return NextResponse.json({
      ok: true,
      message: "Profil guru berhasil diperbarui.",
      data: payload,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Gagal menyimpan profil guru.",
      },
      { status: 500 }
    );
  }
}