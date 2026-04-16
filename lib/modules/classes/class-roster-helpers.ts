import { classes } from "@/lib/mock/data";
import type {
  TeacherClassListItem,
  TeacherClassRosterStudent,
} from "@/types/teacher-session";

const DAY_NAMES = [
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
  "ahad",
  "minggu",
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

function readNestedString(
  source: Record<string, unknown>,
  path: string[]
): string {
  let current: unknown = source;

  for (const key of path) {
    if (!isPlainObject(current)) return "";
    current = current[key];
  }

  return readString(current);
}

function readArrayOfStrings(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => readString(item))
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

export function normalizeText(value: string | undefined | null) {
  return (value || "").trim().toLowerCase();
}

export function buildMockTeacherClasses(): TeacherClassListItem[] {
  return classes.map((item) => ({
    id: item.id,
    name: item.name,
    program: item.program,
    teacher: item.teacher,
    schedule: item.schedule,
    active: item.active,
    atRisk: item.atRisk,
    unpaid: item.unpaid,
    status: item.status,
    source: "mock",
  }));
}

export function parseSchedule(schedule: string) {
  const parts = schedule
    .split("•")
    .map((item) => item.trim())
    .filter(Boolean);

  if (!parts.length) {
    return {
      scheduledDay: "Jadwal belum diatur",
      scheduledTime: "Jam belum diatur",
    };
  }

  const dayParts = parts.filter((item) => {
    const lower = item.toLowerCase();
    return DAY_NAMES.includes(lower);
  });

  const timeParts = parts.filter((item) => {
    const lower = item.toLowerCase();
    const looksLikeDay = DAY_NAMES.includes(lower);
    const looksLikeClock = /\d{1,2}[:.]\d{2}/.test(item);
    const looksLikeDuration = /(menit|jam)/i.test(item);

    return !looksLikeDay && (looksLikeClock || looksLikeDuration);
  });

  const fallbackTimeParts = parts.filter((item) => !dayParts.includes(item));

  return {
    scheduledDay: dayParts.length
      ? dayParts.join(" • ")
      : parts[0] || "Jadwal belum diatur",
    scheduledTime:
      timeParts.length > 0
        ? timeParts.join(" • ")
        : fallbackTimeParts.join(" • ") || "Jam belum diatur",
  };
}

export function resolveClassMetaFromMock(classId: string) {
  const item = classes.find((row) => row.id === classId);

  if (!item) {
    return {
      id: classId,
      name: `Kelas ${classId}`,
      program: "Program",
      teacher: "Guru belum diatur",
      schedule: "Jadwal belum diatur",
      active: 0,
      atRisk: 0,
      unpaid: 0,
      status: "Warning",
    };
  }

  return item;
}

export function mapStudentDocToRosterStudent(params: {
  id: string;
  data: Record<string, unknown>;
  classId: string;
  className: string;
  teacherName: string;
}): TeacherClassRosterStudent {
  const billingStatus =
    readNestedString(params.data, ["billing", "currentStatus"]) ||
    readString(params.data.billingStatus) ||
    readString(params.data.paymentStatus);

  return {
    id: params.id,
    fullName:
      readString(params.data.fullName) ||
      readString(params.data.name) ||
      readString(params.data.studentName) ||
      readString(params.data.nama) ||
      "Tanpa Nama",
    program:
      readString(params.data.program) ||
      readString(params.data.programName) ||
      "Program",
    classId:
      readString(params.data.classId) ||
      readString(params.data.activeClassId) ||
      readNestedString(params.data, ["class", "id"]) ||
      params.classId,
    className:
      readString(params.data.className) ||
      readString(params.data.activeClassName) ||
      readNestedString(params.data, ["class", "name"]) ||
      params.className,
    teacher:
      readString(params.data.teacher) ||
      readString(params.data.teacherName) ||
      readString(params.data.ustadz) ||
      params.teacherName,
    attendanceRiskNote:
      readString(params.data.riskNote) ||
      readString(params.data.attendanceRiskNote) ||
      readString(params.data.note),
    billingStatus,
    preferredDay:
      readString(params.data.preferredDay) ||
      readString(params.data.scheduleDay) ||
      readString(params.data.dayPreference),
    preferredTime:
      readString(params.data.preferredTime) ||
      readString(params.data.scheduleTime) ||
      readString(params.data.timePreference),
  };
}

export function isStudentMatchedToClass(params: {
  student: Record<string, unknown>;
  classId: string;
  className: string;
}) {
  const targetClassId = normalizeText(params.classId);
  const targetClassName = normalizeText(params.className);

  const possibleClassIds = [
    readString(params.student.classId),
    readString(params.student.activeClassId),
    readString(params.student.currentClassId),
    readNestedString(params.student, ["class", "id"]),
    ...readArrayOfStrings(params.student.classIds),
    ...readArrayOfStrings(params.student.enrolledClassIds),
  ]
    .map(normalizeText)
    .filter(Boolean);

  const possibleClassNames = [
    readString(params.student.className),
    readString(params.student.activeClassName),
    readString(params.student.currentClassName),
    readNestedString(params.student, ["class", "name"]),
    ...readArrayOfStrings(params.student.classNames),
  ]
    .map(normalizeText)
    .filter(Boolean);

  if (possibleClassIds.includes(targetClassId)) {
    return true;
  }

  if (targetClassName && possibleClassNames.includes(targetClassName)) {
    return true;
  }

  return false;
}