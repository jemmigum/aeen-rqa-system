import type {
  ClassesToMergeResponse,
  DecisionOverviewResponse,
  StudentsAtRiskResponse,
  TeachersToReviewResponse,
} from "@/types/decision";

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

export async function getDecisionOverviewApi() {
  const response = await fetch("/api/decision/overview", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<DecisionOverviewResponse>(response);
}

export async function getStudentsAtRiskApi() {
  const response = await fetch("/api/decision/students-at-risk", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<StudentsAtRiskResponse>(response);
}

export async function getClassesToMergeApi() {
  const response = await fetch("/api/decision/classes-to-merge", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<ClassesToMergeResponse>(response);
}

export async function getTeachersToReviewApi() {
  const response = await fetch("/api/decision/teachers-to-review", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<TeachersToReviewResponse>(response);
}