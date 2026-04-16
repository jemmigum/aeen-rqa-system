import type {
  TeacherClassListItem,
  TeacherClassListResponse,
  TeacherClassSessionResponse,
} from "@/types/teacher-session";

async function readJson<T>(input: RequestInfo | URL): Promise<T> {
  const response = await fetch(input, {
    method: "GET",
    cache: "no-store",
  });

  const payload = await response.json();

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.message || "Request gagal");
  }

  return payload as T;
}

function cleanText(value: unknown) {
  return String(value || "").trim();
}

function isMetaLikeValue(value: string) {
  const normalized = value.trim().toLowerCase();

  return (
    normalized === "" ||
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

function isPlaceholderProgram(value: string) {
  const normalized = value.trim().toLowerCase();
  return normalized === "" || normalized === "program" || normalized === "-";
}

function isPlaceholderTeacher(value: string) {
  const normalized = value.trim().toLowerCase();
  return normalized === "" || normalized === "guru" || normalized === "-";
}

function isPlaceholderSchedule(value: string) {
  const normalized = value.trim().toLowerCase();
  return normalized === "" || normalized === "-" || normalized === "jadwal belum diatur";
}

function isRealTeacherClassItem(item: TeacherClassListItem) {
  const id = cleanText(item.id);
  const name = cleanText(item.name);
  const program = cleanText(item.program);
  const teacher = cleanText(item.teacher);
  const schedule = cleanText(item.schedule);

  if (isMetaLikeValue(id) || isMetaLikeValue(name)) {
    return false;
  }

  if (isPlaceholderProgram(program) && isPlaceholderTeacher(teacher) && isPlaceholderSchedule(schedule)) {
    return false;
  }

  if (name.toLowerCase().includes("meta")) {
    return false;
  }

  return true;
}

function normalizeTeacherClassItem(item: TeacherClassListItem): TeacherClassListItem {
  const name = cleanText(item.name);
  const program = cleanText(item.program);
  const teacher = cleanText(item.teacher);
  const schedule = cleanText(item.schedule);

  return {
    ...item,
    id: cleanText(item.id),
    name: name || "Kelas",
    program: isPlaceholderProgram(program) ? "-" : program,
    teacher: isPlaceholderTeacher(teacher) ? "-" : teacher,
    schedule: isPlaceholderSchedule(schedule) ? "-" : schedule,
    active: Number(item.active || 0),
    atRisk: Number(item.atRisk || 0),
    unpaid: Number(item.unpaid || 0),
  };
}

function sanitizeTeacherClassItems(items: TeacherClassListItem[]) {
  return items
    .filter(isRealTeacherClassItem)
    .map(normalizeTeacherClassItem)
    .sort((a, b) =>
      cleanText(a.name).localeCompare(cleanText(b.name), "id", {
        sensitivity: "base",
      }),
    );
}

export async function getGuruClassesApi() {
  const response = await readJson<TeacherClassListResponse>("/api/guru/classes");

  return {
    ...response,
    items: sanitizeTeacherClassItems(Array.isArray(response.items) ? response.items : []),
  };
}

export async function getGuruClassSessionApi(classId: string) {
  return readJson<TeacherClassSessionResponse>(`/api/guru/classes/${classId}`);
}