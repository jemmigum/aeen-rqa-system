import type {
  ParentPortalOverviewResponse,
  ParentPortalPaymentHistoryResponse,
  ParentPortalProgressResponse,
} from "@/types/parent-portal";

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

export async function getParentPortalOverviewApi(studentId: string) {
  const response = await fetch(`/api/parent-portal/overview?studentId=${encodeURIComponent(studentId)}`, {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<ParentPortalOverviewResponse>(response);
}

export async function getParentPortalProgressApi(studentId: string) {
  const response = await fetch(
    `/api/parent-portal/student-progress?studentId=${encodeURIComponent(studentId)}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return parseJson<ParentPortalProgressResponse>(response);
}

export async function getParentPortalPaymentHistoryApi(studentId: string) {
  const response = await fetch(
    `/api/parent-portal/payment-history?studentId=${encodeURIComponent(studentId)}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );

  return parseJson<ParentPortalPaymentHistoryResponse>(response);
}