import type { MurajaahRecommendationResponse } from "@/types/murajaah-insight";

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

export async function getMurajaahRecommendationApi(studentId: string) {
  const response = await fetch(
    `/api/parent-portal/recommendation?studentId=${encodeURIComponent(studentId)}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return parseJson<MurajaahRecommendationResponse>(response);
}