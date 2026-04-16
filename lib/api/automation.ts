import type {
  AutomationLogListResponse,
  AutomationOverviewResponse,
  AutomationQueueListResponse,
  AutomationRuleListResponse,
  AutomationRuleMutationResponse,
  AutomationRunResponse,
  AutomationScheduleResponse,
  AutomationChannel,
  AutomationPriority,
  AutomationQueueMutationResponse,
} from "@/types/automation";

async function parseJson<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as T & {
    ok?: boolean;
    message?: string;
    error?: string;
  };

  if (
    !response.ok ||
    (typeof payload === "object" && payload && payload.ok === false)
  ) {
    const message =
      (payload as { error?: string }).error ||
      (payload as { message?: string }).message ||
      "Request gagal diproses";
    throw new Error(message);
  }

  return payload as T;
}

export async function getAutomationOverviewApi() {
  const response = await fetch("/api/automation", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<AutomationOverviewResponse>(response);
}

export async function getAutomationRulesApi() {
  const response = await fetch("/api/automation/rules", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<AutomationRuleListResponse>(response);
}

export async function updateAutomationRuleApi(params: {
  id: string;
  isEnabled?: boolean;
  priority?: AutomationPriority;
  channels?: AutomationChannel[];
}) {
  const response = await fetch("/api/automation/rules", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });

  return parseJson<AutomationRuleMutationResponse>(response);
}

export async function getAutomationLogsApi() {
  const response = await fetch("/api/automation/logs", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<AutomationLogListResponse>(response);
}

export async function getAutomationQueueApi() {
  const response = await fetch("/api/automation/logs?mode=queue", {
    method: "GET",
    cache: "no-store",
  });

  return parseJson<AutomationQueueListResponse>(response);
}

export async function runAutomationEngineApi(dryRun = false) {
  const response = await fetch("/api/automation/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ dryRun }),
  });

  return parseJson<AutomationRunResponse>(response);
}

export async function runAutomationScheduleApi(secret?: string) {
  const response = await fetch("/api/automation/schedule", {
    method: "POST",
    headers: secret
      ? {
          Authorization: `Bearer ${secret}`,
        }
      : undefined,
  });

  return parseJson<AutomationScheduleResponse>(response);
}

export async function retryAutomationQueueApi(id: string) {
  const response = await fetch(`/api/automation/queue/${id}/retry`, {
    method: "POST",
  });

  return parseJson<AutomationQueueMutationResponse>(response);
}

export async function cancelAutomationQueueApi(id: string) {
  const response = await fetch(`/api/automation/queue/${id}/cancel`, {
    method: "POST",
  });

  return parseJson<AutomationQueueMutationResponse>(response);
}