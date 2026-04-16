import { fetchJson } from "@/lib/api/http";
import type { TeacherRecord } from "@/types/teacher";

export async function getTeachersApi() {
  return fetchJson<{
    source: "firestore" | "mock";
    items: TeacherRecord[];
  }>("/api/teachers");
}