import "server-only";

import { isAdminConfigured, getAdminDb } from "@/lib/firebase/admin";
import { buildMockTeacherClasses } from "@/lib/modules/classes/class-roster-helpers";
import type { TeacherClassListItem } from "@/types/teacher-session";
import type { ClassRecord, ClassStatus } from "@/types/class";

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

type ListGuruClassesParams = {
  teacherId?: string;
  teacherName?: string;
  username?: string;
};

function cleanText(value: unknown) {
  return String(value || "").trim();
}

function normalizeKey(value: unknown) {
  return cleanText(value).toLowerCase();
}

function slugifyTeacher(value: string) {
  return normalizeKey(value)
    .replace(/^ustadzah\s+/i, "")
    .replace(/^ustadz\s+/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeClassStatus(value: unknown): ClassStatus {
  const text = normalizeKey(value);

  if (text.includes("sehat")) return "Sehat";
  if (text.includes("regroup")) return "Regroup";
  return "Warning";
}

function isMetaDocId(docId: string) {
  const normalized = normalizeKey(docId);
  return (
    normalized === "_meta" ||
    normalized === "__meta" ||
    normalized === "meta" ||
    normalized === "_bootstrap" ||
    normalized === "__bootstrap" ||
    normalized === "bootstrap" ||
    normalized === "kelas__meta" ||
    normalized === "kelas_meta" ||
    normalized === "kelas meta"
  );
}

function buildTeacherCandidateKeys(params: {
  teacherId?: string;
  teacherName?: string;
  username?: string;
  teacherCode?: string;
}) {
  const set = new Set<string>();

  const teacherId = cleanText(params.teacherId);
  const teacherName = cleanText(params.teacherName);
  const username = cleanText(params.username);
  const teacherCode = cleanText(params.teacherCode);

  if (teacherId) {
    set.add(normalizeKey(teacherId));
  }

  if (teacherName) {
    const normalizedName = normalizeKey(teacherName);
    const teacherSlug = slugifyTeacher(teacherName);

    set.add(normalizedName);

    if (teacherSlug) {
      set.add(teacherSlug);
      set.add(`teacher-${teacherSlug}`);
    }
  }

  if (username) {
    const normalizedUsername = normalizeKey(username);
    set.add(normalizedUsername);
    set.add(`teacher-${normalizedUsername}`);
  }

  if (teacherCode) {
    set.add(normalizeKey(teacherCode));
  }

  return set;
}

function matchesTeacherNameOnly(
  candidateKeys: Set<string>,
  teacherLabel: string
) {
  const raw = cleanText(teacherLabel);
  if (!raw) return false;

  const normalized = normalizeKey(raw);
  const teacherSlug = slugifyTeacher(raw);

  if (candidateKeys.has(normalized)) {
    return true;
  }

  if (teacherSlug && candidateKeys.has(teacherSlug)) {
    return true;
  }

  if (teacherSlug && candidateKeys.has(`teacher-${teacherSlug}`)) {
    return true;
  }

  return false;
}

function normalizeScheduleLabel(value: unknown) {
  const text = cleanText(value);
  return text || "-";
}

function parseTeacherCodeFromTeachersCollection(params: {
  teacherId?: string;
  teacherName?: string;
  username?: string;
}) {
  return async () => {
    const db = getAdminDb();
    if (!db) return "";

    const teacherSnap = await db.collection(`tenants/${TENANT_ID}/teachers`).get();
    const candidateKeys = buildTeacherCandidateKeys(params);

    const matched = teacherSnap.docs.find((doc) => {
      const data = doc.data() as Record<string, unknown>;
      const possibilities = [
        doc.id,
        cleanText(data.id),
        cleanText(data.teacherName),
        cleanText(data.name),
        cleanText(data.fullName),
        cleanText(data.teacherCode),
        cleanText(data.code),
      ].filter(Boolean);

      return possibilities.some((value) =>
        matchesTeacherNameOnly(candidateKeys, String(value))
      );
    });

    if (!matched) return "";

    const data = matched.data() as Record<string, unknown>;
    return cleanText(data.teacherCode || data.code);
  };
}

function normalizeTeacherClassItem(record: ClassRecord): TeacherClassListItem {
  return {
    id: cleanText(record.id),
    name: cleanText(record.name) || "Kelas",
    program: cleanText(record.program) || "-",
    teacher: cleanText(record.teacher) || "-",
    schedule: normalizeScheduleLabel(record.schedule),
    active: Number(record.active || 0),
    atRisk: Number(record.atRisk || 0),
    unpaid: Number(record.unpaid || 0),
    status: normalizeClassStatus(record.status),
    source: "firestore",
  };
}

export async function listGuruClasses(
  params: ListGuruClassesParams = {}
): Promise<{
  source: "firestore" | "mock";
  items: TeacherClassListItem[];
}> {
  if (!isAdminConfigured()) {
    return {
      source: "mock",
      items: buildMockTeacherClasses(),
    };
  }

  const db = getAdminDb();
  if (!db) {
    return {
      source: "mock",
      items: buildMockTeacherClasses(),
    };
  }

  const teacherCode = await parseTeacherCodeFromTeachersCollection(params)();
  const candidateKeys = buildTeacherCandidateKeys({
    teacherId: params.teacherId,
    teacherName: params.teacherName,
    username: params.username,
    teacherCode,
  });

  const classSnap = await db.collection(`tenants/${TENANT_ID}/classes`).get();

  if (classSnap.empty) {
    return {
      source: "mock",
      items: buildMockTeacherClasses(),
    };
  }

  const items = classSnap.docs
    .filter((doc) => !isMetaDocId(doc.id))
    .map((doc) => {
      const data = doc.data() as ClassRecord;
      return normalizeTeacherClassItem(data);
    })
    .filter((item) => matchesTeacherNameOnly(candidateKeys, item.teacher))
    .sort((a, b) =>
      cleanText(a.name).localeCompare(cleanText(b.name), "id", {
        sensitivity: "base",
      })
    );

  return {
    source: "firestore",
    items,
  };
}