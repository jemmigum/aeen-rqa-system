export type AutomationRuleType =
  | "invoice_unpaid_followup"
  | "missing_report_followup"
  | "student_risk_followup";

export type AutomationPriority = "low" | "medium" | "high" | "critical";

export type AutomationRunStatus = "pending" | "success" | "failed" | "skipped" | "cancelled";

export type AutomationChannel = "dashboard" | "wa" | "email";

export type AutomationRule = {
  id: string;
  type: AutomationRuleType;
  name: string;
  description: string;
  isEnabled: boolean;
  priority: AutomationPriority;
  channels: AutomationChannel[];
  createdAt?: string;
  updatedAt?: string;
};

export type AutomationQueueItem = {
  id: string;
  ruleId: string;
  ruleType: AutomationRuleType;
  targetType: "student" | "teacher" | "invoice" | "class";
  targetId: string;
  targetName: string;
  payload: Record<string, unknown>;
  priority: AutomationPriority;
  status: AutomationRunStatus;
  createdAt: string;
  processedAt?: string;
  errorMessage?: string;
};

export type AutomationLogItem = {
  id: string;
  ruleId: string;
  ruleType: AutomationRuleType;
  targetType: "student" | "teacher" | "invoice" | "class";
  targetId: string;
  targetName: string;
  status: AutomationRunStatus;
  message: string;
  createdAt: string;
};

export type AutomationOverview = {
  totalRules: number;
  enabledRules: number;
  pendingQueue: number;
  successToday: number;
  failedToday: number;
  criticalQueue: number;
};

export type AutomationOverviewResponse = {
  ok: boolean;
  overview: AutomationOverview;
};

export type AutomationRuleListResponse = {
  ok: boolean;
  rules: AutomationRule[];
};

export type AutomationLogListResponse = {
  ok: boolean;
  logs: AutomationLogItem[];
};

export type AutomationQueueListResponse = {
  ok: boolean;
  queue: AutomationQueueItem[];
};

export type AutomationRunResponse = {
  ok: boolean;
  message: string;
  queued: number;
  processed: number;
  success: number;
  failed: number;
  skipped: number;
  queue: AutomationQueueItem[];
  logs: AutomationLogItem[];
};

export type AutomationRuleMutationResponse = {
  ok: boolean;
  message: string;
  rule: AutomationRule;
};

export type AutomationQueueMutationResponse = {
  ok: boolean;
  message: string;
  item: AutomationQueueItem;
};

export type AutomationScheduleResponse = {
  ok: boolean;
  message: string;
  result: AutomationRunResponse;
};