import type {
  RewardListResponse,
  RewardSyncResponse,
  StudentRewardOverviewResponse,
} from "@/types/reward";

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

export async function getRewardsApi() {
  const response = await fetch("/api/rewards", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<RewardListResponse>(response);
}

export async function syncRewardsApi(studentId: string) {
  const response = await fetch("/api/rewards/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ studentId }),
  });

  return parseJson<RewardSyncResponse>(response);
}

export async function getStudentRewardsApi(studentId: string) {
  const response = await fetch(`/api/students/${studentId}/rewards`, {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<StudentRewardOverviewResponse>(response);
}