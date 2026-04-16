import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  AutomationChannel,
  AutomationLogItem,
  AutomationOverview,
  AutomationPriority,
  AutomationQueueItem,
  AutomationRule,
} from "@/types/automation";
import {
  buildAutomationOverview,
  DEFAULT_AUTOMATION_RULES,
  normalizeAutomationChannels,
  sortAutomationLogs,
  sortAutomationQueue,
} from "@/lib/modules/automation/automation-helpers";

type RawDoc = Record<string, unknown> & { id?: string };

function toIso(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
    return value;
  }

  if (
    value &&
    typeof value === "object" &&
    "toDate" in (value as Record<string, unknown>) &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  return "";
}

function normalizeRule(doc: RawDoc): AutomationRule {
  return {
    id: String(doc.id || ""),
    type: String(doc["type"] || "invoice_unpaid_followup") as AutomationRule["type"],
    name: String(doc["name"] || "Automation Rule"),
    description: String(doc["description"] || ""),
    isEnabled: Boolean(doc["isEnabled"]),
    priority: String(doc["priority"] || "medium") as AutomationRule["priority"],
    channels: normalizeAutomationChannels(doc["channels"]),
    createdAt: toIso(doc["createdAt"] || ""),
    updatedAt: toIso(doc["updatedAt"] || ""),
  };
}

function normalizeQueueItem(doc: RawDoc): AutomationQueueItem {
  return {
    id: String(doc.id || ""),
    ruleId: String(doc["ruleId"] || ""),
    ruleType: String(doc["ruleType"] || "invoice_unpaid_followup") as AutomationQueueItem["ruleType"],
    targetType: String(doc["targetType"] || "student") as AutomationQueueItem["targetType"],
    targetId: String(doc["targetId"] || ""),
    targetName: String(doc["targetName"] || ""),
    payload:
      doc["payload"] && typeof doc["payload"] === "object"
        ? (doc["payload"] as Record<string, unknown>)
        : {},
    priority: String(doc["priority"] || "medium") as AutomationQueueItem["priority"],
    status: String(doc["status"] || "pending") as AutomationQueueItem["status"],
    createdAt: toIso(doc["createdAt"] || "") || new Date().toISOString(),
    processedAt: toIso(doc["processedAt"] || ""),
    errorMessage: String(doc["errorMessage"] || ""),
  };
}

function normalizeLogItem(doc: RawDoc): AutomationLogItem {
  return {
    id: String(doc.id || ""),
    ruleId: String(doc["ruleId"] || ""),
    ruleType: String(doc["ruleType"] || "invoice_unpaid_followup") as AutomationLogItem["ruleType"],
    targetType: String(doc["targetType"] || "student") as AutomationLogItem["targetType"],
    targetId: String(doc["targetId"] || ""),
    targetName: String(doc["targetName"] || ""),
    status: String(doc["status"] || "pending") as AutomationLogItem["status"],
    message: String(doc["message"] || ""),
    createdAt: toIso(doc["createdAt"] || "") || new Date().toISOString(),
  };
}

async function listCollection(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID,
  limit = 200
) {
  if (!isAdminConfigured()) {
    return [] as RawDoc[];
  }

  const collectionRef = getServerCollectionRef(collectionName, tenantId);
  if (!collectionRef) {
    return [] as RawDoc[];
  }

  const snapshot = await collectionRef.limit(limit).get();

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as RawDoc),
  }));
}

export async function seedAutomationRulesIfMissing(
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return;
  }

  const existing = await listCollection("automationRules", tenantId, 50);
  if (existing.length > 0) {
    return;
  }

  await Promise.all(
    DEFAULT_AUTOMATION_RULES.map(async (rule) => {
      const ref = getServerDocRef("automationRules", rule.id, tenantId);
      if (!ref) return;

      const now = new Date().toISOString();

      await ref.set(
        {
          ...rule,
          createdAt: now,
          updatedAt: now,
        },
        { merge: true }
      );
    })
  );
}

export async function listAutomationRules(
  tenantId = DEFAULT_TENANT_ID
): Promise<AutomationRule[]> {
  await seedAutomationRulesIfMissing(tenantId);

  const items = await listCollection("automationRules", tenantId, 50);

  if (items.length === 0) {
    return DEFAULT_AUTOMATION_RULES;
  }

  return items.map(normalizeRule);
}

export async function updateAutomationRule(params: {
  id: string;
  tenantId?: string;
  isEnabled?: boolean;
  priority?: AutomationPriority;
  channels?: AutomationChannel[];
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const ref = getServerDocRef("automationRules", params.id, tenantId);

  if (!ref) {
    throw new Error("Automation rule reference tidak ditemukan.");
  }

  const payload: Record<string, unknown> = {
    updatedAt: new Date().toISOString(),
  };

  if (typeof params.isEnabled === "boolean") {
    payload.isEnabled = params.isEnabled;
  }

  if (params.priority) {
    payload.priority = params.priority;
  }

  if (params.channels) {
    payload.channels = normalizeAutomationChannels(params.channels);
  }

  await ref.set(payload, { merge: true });

  const snapshot = await ref.get();
  if (!snapshot.exists) {
    throw new Error("Automation rule gagal diperbarui.");
  }

  return normalizeRule({
    id: snapshot.id,
    ...(snapshot.data() as RawDoc),
  });
}

export async function listAutomationQueue(
  tenantId = DEFAULT_TENANT_ID
): Promise<AutomationQueueItem[]> {
  const items = await listCollection("automationQueue", tenantId, 500);
  return sortAutomationQueue(items.map(normalizeQueueItem));
}

export async function getAutomationQueueItemById(
  id: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<AutomationQueueItem | null> {
  const ref = getServerDocRef("automationQueue", id, tenantId);
  if (!ref) return null;

  const snapshot = await ref.get();
  if (!snapshot.exists) return null;

  return normalizeQueueItem({
    id: snapshot.id,
    ...(snapshot.data() as RawDoc),
  });
}

export async function updateAutomationQueueItem(params: {
  id: string;
  tenantId?: string;
  status?: AutomationQueueItem["status"];
  errorMessage?: string;
  processedAt?: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const ref = getServerDocRef("automationQueue", params.id, tenantId);

  if (!ref) {
    throw new Error("Automation queue reference tidak ditemukan.");
  }

  const payload: Record<string, unknown> = {};

  if (params.status) {
    payload.status = params.status;
  }

  if (typeof params.errorMessage === "string") {
    payload.errorMessage = params.errorMessage;
  }

  if (typeof params.processedAt === "string") {
    payload.processedAt = params.processedAt;
  }

  await ref.set(payload, { merge: true });

  const snapshot = await ref.get();
  if (!snapshot.exists) {
    throw new Error("Automation queue item gagal diperbarui.");
  }

  return normalizeQueueItem({
    id: snapshot.id,
    ...(snapshot.data() as RawDoc),
  });
}

export async function listAutomationLogs(
  tenantId = DEFAULT_TENANT_ID
): Promise<AutomationLogItem[]> {
  const items = await listCollection("automationLogs", tenantId, 500);
  return sortAutomationLogs(items.map(normalizeLogItem));
}

export async function getAutomationOverview(
  tenantId = DEFAULT_TENANT_ID
): Promise<AutomationOverview> {
  const [rules, queue, logs] = await Promise.all([
    listAutomationRules(tenantId),
    listAutomationQueue(tenantId),
    listAutomationLogs(tenantId),
  ]);

  return buildAutomationOverview({
    rules,
    queue,
    logs,
  });
}

export async function upsertAutomationQueueItems(
  items: AutomationQueueItem[],
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return;
  }

  await Promise.all(
    items.map(async (item) => {
      const ref = getServerDocRef("automationQueue", item.id, tenantId);
      if (!ref) return;

      await ref.set(item, { merge: true });
    })
  );
}

export async function writeAutomationLogs(
  logs: AutomationLogItem[],
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return;
  }

  await Promise.all(
    logs.map(async (item) => {
      const ref = getServerDocRef("automationLogs", item.id, tenantId);
      if (!ref) return;

      await ref.set(item, { merge: true });
    })
  );
}