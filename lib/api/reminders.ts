import type {
  ReminderApiListResponse,
  ReminderCronResponse,
  ReminderManualSendResponse,
  ReminderMutationResponse,
  ReminderRunResponse,
  ReminderChannel,
} from "@/types/reminder";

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

export async function getRemindersApi() {
  const response = await fetch("/api/reminders", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<ReminderApiListResponse>(response);
}

export async function runRemindersApi() {
  const response = await fetch("/api/reminders/run", {
    method: "POST",
  });

  return parseJson<ReminderRunResponse>(response);
}

export async function cancelReminderApi(id: string) {
  const response = await fetch(`/api/reminders/${id}/cancel`, {
    method: "POST",
  });

  return parseJson<ReminderMutationResponse>(response);
}

export async function retryReminderApi(id: string) {
  const response = await fetch(`/api/reminders/${id}/retry`, {
    method: "POST",
  });

  return parseJson<ReminderMutationResponse>(response);
}

export async function manualSendReminderApi(
  id: string,
  forceChannels?: ReminderChannel[]
) {
  const response = await fetch("/api/reminders/manual-send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id,
      forceChannels,
    }),
  });

  return parseJson<ReminderManualSendResponse>(response);
}

export async function runReminderCronApi(secret?: string) {
  const response = await fetch("/api/reminders/cron", {
    method: "POST",
    headers: secret
      ? {
          Authorization: `Bearer ${secret}`,
        }
      : undefined,
  });

  return parseJson<ReminderCronResponse>(response);
}