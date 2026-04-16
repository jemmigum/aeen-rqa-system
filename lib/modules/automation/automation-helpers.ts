import type {
  AutomationChannel,
  AutomationLogItem,
  AutomationOverview,
  AutomationPriority,
  AutomationQueueItem,
  AutomationRule,
  AutomationRuleType,
} from "@/types/automation";

export const DEFAULT_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: "rule_invoice_unpaid_followup",
    type: "invoice_unpaid_followup",
    name: "Auto Follow-up Invoice Unpaid",
    description: "Membuat antrian follow-up untuk invoice unpaid, partially paid, atau overdue.",
    isEnabled: true,
    priority: "high",
    channels: ["dashboard", "wa"],
  },
  {
    id: "rule_missing_report_followup",
    type: "missing_report_followup",
    name: "Auto Follow-up Missing Report",
    description: "Membuat antrian follow-up untuk guru yang punya missing report.",
    isEnabled: true,
    priority: "critical",
    channels: ["dashboard"],
  },
  {
    id: "rule_student_risk_followup",
    type: "student_risk_followup",
    name: "Auto Follow-up Student Risk",
    description: "Membuat antrian follow-up untuk siswa dengan risk tinggi/kritis.",
    isEnabled: true,
    priority: "high",
    channels: ["dashboard", "wa"],
  },
];

export function priorityRank(priority: AutomationPriority) {
  if (priority === "critical") return 4;
  if (priority === "high") return 3;
  if (priority === "medium") return 2;
  return 1;
}

export function buildAutomationOverview(params: {
  rules: AutomationRule[];
  queue: AutomationQueueItem[];
  logs: AutomationLogItem[];
}): AutomationOverview {
  const today = new Date().toISOString().slice(0, 10);

  return {
    totalRules: params.rules.length,
    enabledRules: params.rules.filter((item) => item.isEnabled).length,
    pendingQueue: params.queue.filter((item) => item.status === "pending").length,
    successToday: params.logs.filter(
      (item) => item.status === "success" && item.createdAt.slice(0, 10) === today
    ).length,
    failedToday: params.logs.filter(
      (item) => item.status === "failed" && item.createdAt.slice(0, 10) === today
    ).length,
    criticalQueue: params.queue.filter(
      (item) => item.status === "pending" && item.priority === "critical"
    ).length,
  };
}

export function buildAutomationQueueId(
  ruleType: AutomationRuleType,
  targetId: string
) {
  return `${ruleType}-${targetId}`;
}

export function sortAutomationQueue(items: AutomationQueueItem[]) {
  return [...items].sort((a, b) => {
    const statusWeight = (value: AutomationQueueItem["status"]) => {
      if (value === "pending") return 5;
      if (value === "failed") return 4;
      if (value === "success") return 3;
      if (value === "skipped") return 2;
      return 1;
    };

    const statusDiff = statusWeight(b.status) - statusWeight(a.status);
    if (statusDiff !== 0) return statusDiff;

    const priorityDiff = priorityRank(b.priority) - priorityRank(a.priority);
    if (priorityDiff !== 0) return priorityDiff;

    return String(b.createdAt || "").localeCompare(String(a.createdAt || ""), "id");
  });
}

export function sortAutomationLogs(items: AutomationLogItem[]) {
  return [...items].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""), "id")
  );
}

export function dedupeAutomationQueue(items: AutomationQueueItem[]) {
  const map = new Map<string, AutomationQueueItem>();

  for (const item of items) {
    const existing = map.get(item.id);

    if (!existing) {
      map.set(item.id, item);
      continue;
    }

    if (priorityRank(item.priority) > priorityRank(existing.priority)) {
      map.set(item.id, item);
      continue;
    }

    if (String(item.createdAt).localeCompare(String(existing.createdAt), "id") > 0) {
      map.set(item.id, item);
    }
  }

  return sortAutomationQueue(Array.from(map.values()));
}

export function normalizeAutomationChannels(value: unknown): AutomationChannel[] {
  if (!Array.isArray(value)) {
    return ["dashboard"];
  }

  const allowed: AutomationChannel[] = ["dashboard", "wa", "email"];
  const filtered = value.filter((item): item is AutomationChannel =>
    typeof item === "string" && allowed.includes(item as AutomationChannel)
  );

  return filtered.length > 0 ? Array.from(new Set(filtered)) : ["dashboard"];
}