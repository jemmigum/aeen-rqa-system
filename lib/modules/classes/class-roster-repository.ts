import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type { TeacherClassSessionContext } from "@/types/teacher-session";

type ClassRecord = {
  id: string;
  name: string;
  program: string;
  teacher: string;
  schedule: string;
  active: number;
  atRisk: number;
  unpaid: number;
  minCapacity: number;
  idealCapacity: number;
  maxCapacity: number;
  zoom: string;
  status: "Sehat" | "Warning" | "Regroup";
};

type StudentRecord = {
  id?: string;
  legacyId?: string;
  fullName?: string;
  program?: string;
  className?: string;
  teacher?: string;
  preferredDay?: string;
  preferredTime?: string;
  riskLevel?: string;
  billing?: {
    currentStatus?: string;
  };
};

type StudentScheduleAssignmentRecord = {
  id: string;
  studentId: string;
  studentName: string;
  program: string;
  slotIndex: number;
  day: string;
  time: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
};

function cleanText(value: unknown) {
  return String(value || "").trim();
}

function normalizeText(value: unknown) {
  return cleanText(value).toLowerCase();
}

function normalizeTime(value: unknown) {
  return cleanText(value).replace(":", ".");
}

function isAutoClassId(classId: string) {
  return cleanText(classId).startsWith("cls-auto__");
}

function parseSchedule(schedule: string) {
  const parts = cleanText(schedule)
    .split("•")
    .map((item) => item.trim())
    .filter(Boolean);

  const time = parts[parts.length - 1] || "";
  const days = parts.slice(0, Math.max(parts.length - 1, 1));

  return {
    day: days[0] || "",
    time: normalizeTime(time),
  };
}

function normalizeStudentFromDoc(docId: string, raw: StudentRecord) {
  const id = cleanText(raw.id || raw.legacyId || docId);

  return {
    id,
    fullName: cleanText(raw.fullName),
    program: cleanText(raw.program),
    preferredDay: cleanText(raw.preferredDay),
    preferredTime: cleanText(raw.preferredTime),
    billingStatus: cleanText(raw.billing?.currentStatus),
    attendanceRiskNote: cleanText(raw.riskLevel),
  };
}

async function getClassDoc(
  classId: string,
  tenantId: string,
): Promise<ClassRecord> {
  const ref = getServerDocRef("classes", classId, tenantId);

  if (!ref) {
    throw new Error("Dokumen kelas tidak ditemukan.");
  }

  const snapshot = await ref.get();

  if (!snapshot.exists) {
    throw new Error("Kelas tidak ditemukan.");
  }

  return snapshot.data() as ClassRecord;
}

async function buildStudentsFromAssignments(params: {
  tenantId: string;
  classId: string;
  teacherName: string;
  program: string;
  scheduledDay: string;
  scheduledTime: string;
  className: string;
}) {
  const assignmentsRef = getServerCollectionRef(
    "studentScheduleAssignments",
    params.tenantId,
  );
  const studentsRef = getServerCollectionRef("students", params.tenantId);

  if (!assignmentsRef) {
    return [];
  }

  const assignmentSnapshot = await assignmentsRef
    .where("isActive", "==", true)
    .get();

  const matchedAssignments = assignmentSnapshot.docs
    .map((doc) => doc.data() as StudentScheduleAssignmentRecord)
    .filter((item) => cleanText(item.id) !== "_bootstrap")
    .filter((item) => normalizeText(item.program) === normalizeText(params.program))
    .filter(
      (item) => normalizeText(item.teacherName) === normalizeText(params.teacherName),
    )
    .filter((item) => normalizeText(item.day) === normalizeText(params.scheduledDay))
    .filter(
      (item) => normalizeTime(item.time) === normalizeTime(params.scheduledTime),
    );

  if (matchedAssignments.length === 0) {
    return [];
  }

  const assignmentStudentIds = Array.from(
    new Set(matchedAssignments.map((item) => cleanText(item.studentId)).filter(Boolean)),
  );

  const studentsMap = new Map<
    string,
    ReturnType<typeof normalizeStudentFromDoc>
  >();

  if (studentsRef) {
    const studentSnapshot = await studentsRef.get();

    studentSnapshot.docs.forEach((doc) => {
      const normalized = normalizeStudentFromDoc(
        doc.id,
        doc.data() as StudentRecord,
      );

      const keys = [doc.id, normalized.id]
        .map((item) => cleanText(item))
        .filter(Boolean);

      keys.forEach((key) => {
        studentsMap.set(key, normalized);
      });
    });
  }

  return matchedAssignments.map((assignment) => {
    const studentId = cleanText(assignment.studentId);
    const studentDoc = studentsMap.get(studentId);

    return {
      id: studentId,
      fullName:
        studentDoc?.fullName || cleanText(assignment.studentName) || studentId,
      program:
        studentDoc?.program || cleanText(assignment.program) || params.program,
      classId: params.classId,
      className: params.className,
      teacher: params.teacherName,
      attendanceRiskNote: studentDoc?.attendanceRiskNote || "",
      billingStatus: studentDoc?.billingStatus || "",
      preferredDay: studentDoc?.preferredDay || cleanText(assignment.day),
      preferredTime: studentDoc?.preferredTime || normalizeTime(assignment.time),
    };
  });
}

export async function getTeacherClassSessionContext(
  classId: string,
  tenantId = DEFAULT_TENANT_ID,
): Promise<TeacherClassSessionContext> {
  if (!isAdminConfigured()) {
    return {
      classId,
      className: "Kelas Guru",
      program: "-",
      teacherName: "-",
      scheduledDay: "-",
      scheduledTime: "-",
      source: "mock",
      students: [],
    };
  }

  const classDoc = await getClassDoc(classId, tenantId);
  const parsedSchedule = parseSchedule(classDoc.schedule || "");

  const teacherName = cleanText(classDoc.teacher);
  const program = cleanText(classDoc.program);
  const scheduledDay = cleanText(parsedSchedule.day);
  const scheduledTime = normalizeTime(parsedSchedule.time);

  let students: TeacherClassSessionContext["students"] = [];

  if (isAutoClassId(classId)) {
    students = await buildStudentsFromAssignments({
      tenantId,
      classId,
      teacherName,
      program,
      scheduledDay,
      scheduledTime,
      className: cleanText(classDoc.name),
    });
  }

  return {
    classId: cleanText(classDoc.id),
    className: cleanText(classDoc.name),
    program,
    teacherName,
    scheduledDay,
    scheduledTime,
    source: "firestore",
    students,
  };
}