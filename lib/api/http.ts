import type { ApiErrorPayload } from "@/types/api";

export async function fetchJson<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`Request gagal (${response.status})`);
    }

    throw new Error("Response bukan JSON yang valid");
  }

  if (!response.ok) {
    const errorPayload = data as ApiErrorPayload;
    throw new Error(
      errorPayload?.message ||
        errorPayload?.error ||
        `Terjadi kesalahan pada request (${response.status})`
    );
  }

  return data as T;
}