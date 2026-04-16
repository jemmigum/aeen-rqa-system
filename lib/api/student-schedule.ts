import { fetchJson } from "@/lib/api/http";
import type {
  SaveStudentSchedulePayload,
  StudentScheduleAssignment,
} from "@/types/student-schedule";

export async function getStudentScheduleApi(studentId: string) {
  return fetchJson<{
    source: "firestore" | "mock";
    items: StudentScheduleAssignment[];
  }>(`/api/students/${studentId}/schedule`);
}

export async function saveStudentScheduleApi(
  studentId: string,
  payload: SaveStudentSchedulePayload
) {
  const response = await fetch(`/api/students/${studentId}/schedule`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Gagal menyimpan jadwal siswa.");
  }

  return (await response.json()) as {
    ok: boolean;
    source: "firestore" | "mock";
    items: StudentScheduleAssignment[];
  };
}