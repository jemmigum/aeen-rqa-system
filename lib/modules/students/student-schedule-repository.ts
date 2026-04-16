import "server-only";

import { randomUUID } from "crypto";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import { syncClassesFromStudentAssignments } from "@/lib/modules/classes/class-repository";
import type { StudentRecord } from "@/types/student";
import type {
  SaveStudentSchedulePayload,
  StudentScheduleAssignment,
} from "@/types/student-schedule";
import type { TeacherRecord } from "@/types/teacher";

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

function nowIso() {
  return new Date().toISOString();
}

function normalizeTimeValue(value: unknown) {
  return String(value || "")
    .trim()
    .replace(":", ".")
    .replace(/\s+/g, "");
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

function normalizeTimeArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => normalizeTimeValue(item)).filter(Boolean);
}

function normalizeTeacherRecord(
  docId: string,
  raw: Record<string, unknown>
): TeacherRecord {
  const teacherName = String(
    raw.teacherName || raw.name || raw.fullName || ""
  ).trim();

  const availableDays = normalizeStringArray(
    raw.availableDays ||
      raw.days ||
      raw.teachingDays ||
      raw.scheduleDays ||
      raw.activeDays
  );

  const availableTimes = normalizeTimeArray(
    raw.availableTimes ||
      raw.times ||
      raw.teachingTimes ||
      raw.scheduleTimes ||
      raw.activeTimes
  );

  return {
    id: String(raw.id || docId).trim(),
    teacherName,
    teacherCode: String(raw.teacherCode || raw.code || "").trim(),
    zoomLink: String(raw.zoomLink || "").trim(),
    zoomMeetingId: String(raw.zoomMeetingId || "").trim(),
    zoomPasscode: String(raw.zoomPasscode || "").trim(),
    availableDays,
    availableTimes,
    isActive:
      typeof raw.isActive === "boolean"
        ? raw.isActive
        : String(raw.status || "active").toLowerCase() !== "inactive",
    updatedBy: String(raw.updatedBy || "").trim(),
    updatedAt: String(raw.updatedAt || "").trim(),
    createdAt: String(raw.createdAt || "").trim(),
  };
}

async function resolveStudentRecordByIdentifier(
  identifier: string,
  tenantId: string
): Promise<{
  ref: FirebaseFirestore.DocumentReference;
  record: StudentRecord;
  canonicalStudentId: string;
}> {
  const cleanedIdentifier = String(identifier || "").trim();

  if (!cleanedIdentifier) {
    throw new Error("Student ID tidak valid.");
  }

  const exactRef = getServerDocRef("students", cleanedIdentifier, tenantId);
  if (exactRef) {
    const exactSnap = await exactRef.get();
    if (exactSnap.exists) {
      const exactRecord = exactSnap.data() as StudentRecord;
      return {
        ref: exactRef,
        record: exactRecord,
        canonicalStudentId: String(
          exactRecord.id || exactRecord.legacyId || exactSnap.id
        ).trim(),
      };
    }
  }

  const studentsRef = getServerCollectionRef("students", tenantId);
  if (!studentsRef) {
    throw new Error("Collection students tidak ditemukan.");
  }

  const [idMatches, legacyMatches] = await Promise.all([
    studentsRef.where("id", "==", cleanedIdentifier).limit(1).get(),
    studentsRef.where("legacyId", "==", cleanedIdentifier).limit(1).get(),
  ]);

  const matchedDoc = idMatches.docs[0] || legacyMatches.docs[0] || null;

  if (!matchedDoc) {
    throw new Error("Data siswa tidak ditemukan.");
  }

  const record = matchedDoc.data() as StudentRecord;

  return {
    ref: matchedDoc.ref,
    record,
    canonicalStudentId: String(
      record.id || record.legacyId || matchedDoc.id
    ).trim(),
  };
}

export async function listActiveTeachers(
  tenantId = DEFAULT_TENANT_ID
): Promise<TeacherRecord[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const ref = getServerCollectionRef("teachers", tenantId);
  if (!ref) {
    throw new Error("Collection teachers tidak ditemukan.");
  }

  const snapshot = await ref.limit(1000).get();

  return snapshot.docs
    .map((doc) =>
      normalizeTeacherRecord(
        doc.id,
        (doc.data() || {}) as Record<string, unknown>
      )
    )
    .filter((item) => item.id !== "_bootstrap")
    .filter((item) => item.teacherName)
    .filter((item) => item.isActive !== false)
    .sort((a, b) =>
      String(a.teacherName || "").localeCompare(
        String(b.teacherName || ""),
        "id",
        {
          sensitivity: "base",
        }
      )
    );
}

export async function listStudentActiveScheduleAssignments(
  studentId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<StudentScheduleAssignment[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const ref = getServerCollectionRef("studentScheduleAssignments", tenantId);
  if (!ref) return [];

  const snapshot = await ref
    .where("studentId", "==", studentId)
    .where("isActive", "==", true)
    .limit(100)
    .get();

  return snapshot.docs
    .map((doc) => doc.data() as StudentScheduleAssignment)
    .filter((item) => item.id !== "_bootstrap")
    .sort((a, b) => a.slotIndex - b.slotIndex);
}

export async function replaceStudentScheduleAssignments(
  payload: SaveStudentSchedulePayload,
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return {
      ok: false,
      mode: "mock" as const,
      assignments: [] as StudentScheduleAssignment[],
    };
  }

  const assignmentCollectionRef = getServerCollectionRef(
    "studentScheduleAssignments",
    tenantId
  );

  if (!assignmentCollectionRef) {
    return {
      ok: false,
      mode: "firestore" as const,
      assignments: [] as StudentScheduleAssignment[],
    };
  }

  const {
    ref: studentRef,
    record: student,
    canonicalStudentId,
  } = await resolveStudentRecordByIdentifier(payload.studentId, tenantId);

  const teacherIds = Array.from(
    new Set(payload.slots.map((slot) => slot.teacherId).filter(Boolean))
  );

  const teacherSnapshots = await Promise.all(
    teacherIds.map(async (teacherId) => {
      const ref = getServerDocRef("teachers", teacherId, tenantId);
      return ref ? ref.get() : null;
    })
  );

  const teacherMap = new Map<string, TeacherRecord>();
  teacherSnapshots.forEach((snap) => {
    if (snap?.exists) {
      const teacher = normalizeTeacherRecord(
        snap.id,
        (snap.data() || {}) as Record<string, unknown>
      );
      teacherMap.set(teacher.id, teacher);
    }
  });

  const existingAssignments = await assignmentCollectionRef
    .where("studentId", "==", canonicalStudentId)
    .where("isActive", "==", true)
    .get();

  const currentNow = nowIso();
  const currentDate = todayYmd();

  const nextAssignments: StudentScheduleAssignment[] = payload.slots.map(
    (slot) => {
      const teacher = teacherMap.get(slot.teacherId);

      if (!teacher) {
        throw new Error(`Guru ${slot.teacherId} tidak ditemukan.`);
      }

      const assignmentId = `SSA-${canonicalStudentId}-${slot.slotIndex}-${randomUUID().slice(0, 8)}`;

      return {
        id: assignmentId,
        studentId: canonicalStudentId,
        studentName: payload.studentName || student.fullName,
        program: payload.program,
        slotIndex: slot.slotIndex,
        day: slot.day,
        time: normalizeTimeValue(slot.time),
        teacherId: teacher.id,
        teacherName: teacher.teacherName,
        zoomOwnerType: "teacher",
        zoomOwnerId: teacher.id,
        zoomLink: teacher.zoomLink || "",
        isActive: true,
        effectiveStartDate: currentDate,
        effectiveEndDate: "",
        updatedBy: payload.updatedBy || "admin-ui",
        updatedAt: currentNow,
        createdAt: currentNow,
      };
    }
  );

  const disableWrites = existingAssignments.docs.map((doc) =>
    doc.ref.set(
      {
        isActive: false,
        effectiveEndDate: currentDate,
        updatedAt: currentNow,
        updatedBy: payload.updatedBy || "admin-ui",
      },
      { merge: true }
    )
  );

  const createWrites = nextAssignments.map((assignment) =>
    assignmentCollectionRef.doc(assignment.id).set(assignment, { merge: true })
  );

  await Promise.all([...disableWrites, ...createWrites]);

  await studentRef.set(
    {
      program: payload.program,
      preferredDay:
        payload.program === "RQA"
          ? "Senin-Sabtu"
          : nextAssignments
              .map((item) => item.day)
              .filter(Boolean)
              .join(", "),
      preferredTime:
        payload.program === "RQA"
          ? normalizeTimeValue(nextAssignments[0]?.time) ||
            normalizeTimeValue(student.preferredTime || "")
          : nextAssignments
              .map((item) => normalizeTimeValue(item.time))
              .filter(Boolean)
              .join(", "),
      teacher: nextAssignments[0]?.teacherName || student.teacher || "",
      updatedAt: currentNow,
    },
    { merge: true }
  );

  await syncClassesFromStudentAssignments(tenantId);

  return {
    ok: true,
    mode: "firestore" as const,
    assignments: nextAssignments,
  };
}