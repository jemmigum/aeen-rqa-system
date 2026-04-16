import type { StudentReminderInboxResponse } from "@/types/reminder";

async function parseJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & {
    ok?: boolean;
    message?: string;
    error?: string;
  };

  if (
    !response.ok ||
    (typeof payload === "object" && payload && "ok" in payload && payload.ok === false)
  ) {
    const message =
      (payload as { error?: string }).error ||
      (payload as { message?: string }).message ||
      "Request gagal diproses";
    throw new Error(message);
  }

  return payload as T;
}

export async function getStudentReminderInboxApi(studentId: string) {
  const response = await fetch(`/api/students/${studentId}/notifications`, {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<StudentReminderInboxResponse>(response);
}