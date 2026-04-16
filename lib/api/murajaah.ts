import { fetchJson } from "@/lib/api/http";
import type {
  StudentMurajaahHeatmapBundle,
  SubmitStandaloneMurajaahPayload,
  MurajaahLogRecord,
} from "@/types/murajaah-heatmap";

export type StudentHeatmapApiPayload = {
  ok: true;
  source: string;
  data: StudentMurajaahHeatmapBundle;
};

export type StudentMurajaahLogsApiPayload = {
  ok: true;
  source: string;
  total: number;
  items: MurajaahLogRecord[];
};

export type SubmitStandaloneMurajaahApiPayload = {
  ok: true;
  mode: "mock" | "firestore";
  items: MurajaahLogRecord[];
  heatmap: StudentMurajaahHeatmapBundle;
};

export async function getStudentHeatmapApi(studentId: string) {
  return fetchJson<StudentHeatmapApiPayload>(`/api/students/${studentId}/heatmap`);
}

export async function getStudentMurajaahLogsApi(studentId: string) {
  return fetchJson<StudentMurajaahLogsApiPayload>(`/api/students/${studentId}/murajaah`);
}

export async function submitStandaloneMurajaahApi(payload: SubmitStandaloneMurajaahPayload) {
  return fetchJson<SubmitStandaloneMurajaahApiPayload>("/api/murajaah/submit", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}