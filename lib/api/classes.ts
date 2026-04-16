import { fetchJson } from "@/lib/api/http";
import type { ClassesApiPayload, ClassHealthRebuildPayload } from "@/types/api";

export async function getClassesApi() {
  return fetchJson<ClassesApiPayload>("/api/classes");
}

export async function rebuildClassHealthApi() {
  return fetchJson<ClassHealthRebuildPayload>("/api/class-health/rebuild", {
    method: "POST",
  });
}