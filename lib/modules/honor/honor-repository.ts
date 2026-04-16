import "server-only";

import * as firebaseAdminModule from "@/lib/firebase/admin";
import {
  getHonorConfig,
  createHonorPayoutRecord,
  listHonorPayouts,
} from "@/lib/modules/honor/honor-config-repository";
import {
  buildTeacherHonorSummary,
  normalizeHonorRequestRecord,
  normalizeHonorSessionItem,
} from "@/lib/modules/honor/honor-helpers";
import type {
  CreateHonorRequestPayload,
  HonorDashboardResponse,
  HonorRequestMutationResponse,
  HonorRequestRecord,
  HonorSessionItem,
  TeacherHonorDetailResponse,
  TeacherHonorSummary,
} from "@/types/honor";

type UnknownRecord = Record<string, unknown>;

type FirestoreLike = {
  collection: (path: string) => {
    get: () => Promise<{
      docs: Array<{
        id: string;
        data: () => UnknownRecord;
      }>;
    }>;
    doc: (id?: string) => {
      id: string;
      get: () => Promise<{
        exists: boolean;
        id: string;
        data: () => UnknownRecord;
      }>;
      set: (data: UnknownRecord, options?: { merge?: boolean }) => Promise<void>;
      update: (data: UnknownRecord) => Promise<void>;
    };
  };
};

function getDb(): FirestoreLike {
  const maybeDb =
    (firebaseAdminModule as Record<string, unknown>).adminDb ??
    (firebaseAdminModule as Record<string, unknown>).db ??
    (firebaseAdminModule as Record<string, unknown>).firestore;

  if (
    !maybeDb ||
    typeof maybeDb !== "object" ||
    typeof (maybeDb as { collection?: unknown }).collection !== "function"
  ) {
    throw new Error('Firestore admin instance tidak ditemukan di "@/lib/firebase/admin".');
  }

  return maybeDb as FirestoreLike;
}

function sessionReportsPath(tenantId: string) {
  return `tenants/${tenantId}/sessionReports`;
}

function honorRequestsPath(tenantId: string) {
  return `tenants/${tenantId}/honorRequests`;
}

async function listHonorSessions(
  tenantId: string,
): Promise<HonorSessionItem[]> {
  const db = getDb();
  const snapshot = await db.collection(sessionReportsPath(tenantId)).get();

  return snapshot.docs.map((doc) =>
    normalizeHonorSessionItem(tenantId, doc.id, doc.data()),
  );
}

async function listHonorRequests(
  tenantId: string,
): Promise<HonorRequestRecord[]> {
  const db = getDb();
  const snapshot = await db.collection(honorRequestsPath(tenantId)).get();

  return snapshot.docs
    .map((doc) => normalizeHonorRequestRecord(tenantId, doc.id, doc.data()))
    .sort((a, b) =>
      String(b.requestedAt || b.createdAt || "").localeCompare(
        String(a.requestedAt || a.createdAt || ""),
        "id",
      ),
    );
}

export async function getHonorDashboard(
  tenantId: string,
): Promise<HonorDashboardResponse> {
  const [sessions, requests, config] = await Promise.all([
    listHonorSessions(tenantId),
    listHonorRequests(tenantId),
    getHonorConfig(tenantId),
  ]);

  const teacherMap = new Map<
    string,
    {
      teacherName: string;
      sessions: HonorSessionItem[];
    }
  >();

  for (const session of sessions) {
    const bucket = teacherMap.get(session.teacherId);

    if (!bucket) {
      teacherMap.set(session.teacherId, {
        teacherName: session.teacherName,
        sessions: [session],
      });
      continue;
    }

    bucket.sessions.push(session);
  }

  const teachers: TeacherHonorSummary[] = Array.from(teacherMap.entries())
    .map(([teacherId, value]) =>
      buildTeacherHonorSummary(
        teacherId,
        value.teacherName,
        value.sessions,
        requests,
        config.unitRate,
      ),
    )
    .sort((a, b) => b.totalAmountAvailable - a.totalAmountAvailable);

  return {
    ok: true,
    tenantId,
    source: "firestore",
    unitRate: config.unitRate,
    currency: "IDR",
    teachers,
    requests,
    generatedAt: new Date().toISOString(),
  };
}

export async function getTeacherHonorDetail(
  tenantId: string,
  teacherId: string,
): Promise<TeacherHonorDetailResponse> {
  const [sessions, requests, config] = await Promise.all([
    listHonorSessions(tenantId),
    listHonorRequests(tenantId),
    getHonorConfig(tenantId),
  ]);

  const teacherSessions = sessions.filter((item) => item.teacherId === teacherId);
  const teacherRequests = requests.filter((item) => item.teacherId === teacherId);

  const teacherName =
    teacherSessions[0]?.teacherName ||
    teacherRequests[0]?.teacherName ||
    "Guru";

  const summary =
    teacherSessions.length || teacherRequests.length
      ? buildTeacherHonorSummary(
          teacherId,
          teacherName,
          teacherSessions,
          teacherRequests,
          config.unitRate,
        )
      : null;

  return {
    ok: true,
    tenantId,
    source: "firestore",
    unitRate: config.unitRate,
    currency: "IDR",
    summary,
    sessions: teacherSessions.sort((a, b) =>
      String(b.scheduledDate || b.submittedAt || "").localeCompare(
        String(a.scheduledDate || a.submittedAt || ""),
        "id",
      ),
    ),
    requests: teacherRequests,
    generatedAt: new Date().toISOString(),
  };
}

export async function createHonorRequest(
  tenantId: string,
  payload: CreateHonorRequestPayload,
): Promise<HonorRequestMutationResponse> {
  const db = getDb();
  const [sessions, config] = await Promise.all([
    listHonorSessions(tenantId),
    getHonorConfig(tenantId),
  ]);

  const eligibleSessions = sessions.filter(
    (item) =>
      item.teacherId === payload.teacherId &&
      item.honorEligible &&
      item.honorUnitCount > 0 &&
      item.claimStatus === "available",
  );

  if (!eligibleSessions.length) {
    throw new Error("Tidak ada sesi honor yang tersedia untuk diajukan");
  }

  const requestRef = db.collection(honorRequestsPath(tenantId)).doc();
  const now = new Date();

  const teacherName =
    payload.teacherName || eligibleSessions[0]?.teacherName || "Guru";

  const totalUnits = eligibleSessions.reduce(
    (sum, item) => sum + item.honorUnitCount,
    0,
  );

  const requestDoc: UnknownRecord = {
    tenantId,
    teacherId: payload.teacherId,
    teacherName,
    sessionIds: eligibleSessions.map((item) => item.id),
    totalSessions: eligibleSessions.length,
    totalUnits,
    totalAmount: totalUnits * config.unitRate,
    unitRate: config.unitRate,
    currency: "IDR",
    status: "requested",
    note: payload.note ?? null,
    adminNote: null,
    requestedAt: now,
    approvedAt: null,
    rejectedAt: null,
    paidAt: null,
    createdAt: now,
    updatedAt: now,
  };

  await requestRef.set(requestDoc);

  await Promise.all(
    eligibleSessions.map(async (session) => {
      await db.collection(sessionReportsPath(tenantId)).doc(session.id).set(
        {
          honorClaimStatus: "requested",
          honorRequestId: requestRef.id,
          updatedAt: now,
        },
        { merge: true },
      );
    }),
  );

  return {
    ok: true,
    tenantId,
    requestId: requestRef.id,
    message: "Pengajuan honor berhasil dibuat",
    generatedAt: new Date().toISOString(),
  };
}

export async function approveHonorRequest(
  tenantId: string,
  requestId: string,
  adminNote?: string | null,
): Promise<HonorRequestMutationResponse> {
  const db = getDb();
  const requestRef = db.collection(honorRequestsPath(tenantId)).doc(requestId);
  const requestSnap = await requestRef.get();

  if (!requestSnap.exists) {
    throw new Error("Request honor tidak ditemukan");
  }

  const request = normalizeHonorRequestRecord(
    tenantId,
    requestSnap.id,
    requestSnap.data(),
  );

  const now = new Date();

  await requestRef.update({
    status: "approved",
    adminNote: adminNote ?? null,
    approvedAt: now,
    updatedAt: now,
  });

  await Promise.all(
    request.sessionIds.map(async (sessionId) => {
      await db.collection(sessionReportsPath(tenantId)).doc(sessionId).set(
        {
          honorClaimStatus: "approved",
          honorRequestId: requestId,
          updatedAt: now,
        },
        { merge: true },
      );
    }),
  );

  return {
    ok: true,
    tenantId,
    requestId,
    message: "Request honor disetujui",
    generatedAt: new Date().toISOString(),
  };
}

export async function rejectHonorRequest(
  tenantId: string,
  requestId: string,
  adminNote?: string | null,
): Promise<HonorRequestMutationResponse> {
  const db = getDb();
  const requestRef = db.collection(honorRequestsPath(tenantId)).doc(requestId);
  const requestSnap = await requestRef.get();

  if (!requestSnap.exists) {
    throw new Error("Request honor tidak ditemukan");
  }

  const request = normalizeHonorRequestRecord(
    tenantId,
    requestSnap.id,
    requestSnap.data(),
  );

  const now = new Date();

  await requestRef.update({
    status: "rejected",
    adminNote: adminNote ?? null,
    rejectedAt: now,
    updatedAt: now,
  });

  await Promise.all(
    request.sessionIds.map(async (sessionId) => {
      await db.collection(sessionReportsPath(tenantId)).doc(sessionId).set(
        {
          honorClaimStatus: "available",
          honorRequestId: null,
          updatedAt: now,
        },
        { merge: true },
      );
    }),
  );

  return {
    ok: true,
    tenantId,
    requestId,
    message: "Request honor ditolak",
    generatedAt: new Date().toISOString(),
  };
}

export async function markHonorRequestPaid(
  tenantId: string,
  requestId: string,
  adminNote?: string | null,
): Promise<HonorRequestMutationResponse> {
  const db = getDb();
  const requestRef = db.collection(honorRequestsPath(tenantId)).doc(requestId);
  const requestSnap = await requestRef.get();

  if (!requestSnap.exists) {
    throw new Error("Request honor tidak ditemukan");
  }

  const request = normalizeHonorRequestRecord(
    tenantId,
    requestSnap.id,
    requestSnap.data(),
  );

  if (request.status !== "approved") {
    throw new Error("Hanya request approved yang bisa ditandai paid");
  }

  const now = new Date();

  await requestRef.update({
    status: "paid",
    adminNote: adminNote ?? null,
    paidAt: now,
    updatedAt: now,
  });

  await Promise.all(
    request.sessionIds.map(async (sessionId) => {
      await db.collection(sessionReportsPath(tenantId)).doc(sessionId).set(
        {
          honorClaimStatus: "paid",
          honorRequestId: requestId,
          updatedAt: now,
        },
        { merge: true },
      );
    }),
  );

  await createHonorPayoutRecord(
    {
      requestId,
      teacherId: request.teacherId,
      teacherName: request.teacherName,
      totalUnits: request.totalUnits,
      totalAmount: request.totalAmount,
      currency: "IDR",
      paidAt: now.toISOString(),
      note: adminNote ?? null,
    },
    tenantId,
  );

  return {
    ok: true,
    tenantId,
    requestId,
    message: "Honor berhasil ditandai paid",
    generatedAt: new Date().toISOString(),
  };
}

export { listHonorPayouts };