"use client";

import type { AutomationQueueItem } from "@/types/automation";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";
import { Button } from "@/components/ui/button";

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function AutomationQueueCard({
  items,
  actingQueueId,
  onRetry,
  onCancel,
}: {
  items: AutomationQueueItem[];
  actingQueueId?: string;
  onRetry?: (item: AutomationQueueItem) => void;
  onCancel?: (item: AutomationQueueItem) => void;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Queue"
        title="Automation Queue"
        description="Antrian tindakan otomatis yang dibentuk dari rules aktif."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada automation queue.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-[20px] border border-[var(--border)] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">{item.targetName}</p>
                  <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                    {item.ruleType} • {item.targetType}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <StatusPill value={item.priority} />
                  <StatusPill value={item.status} />
                </div>
              </div>

              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                Dibuat: {formatDateTime(item.createdAt)}
              </p>
              {item.processedAt ? (
                <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                  Diproses: {formatDateTime(item.processedAt)}
                </p>
              ) : null}
              {item.errorMessage ? (
                <p className="mt-1 text-xs text-red-600">
                  Error: {item.errorMessage}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                {item.status === "failed" || item.status === "cancelled" ? (
                  <Button
                    type="button"
                    disabled={actingQueueId === item.id}
                    onClick={() => onRetry?.(item)}
                  >
                    {actingQueueId === item.id ? "Memproses..." : "Retry"}
                  </Button>
                ) : null}

                {item.status === "pending" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={actingQueueId === item.id}
                    onClick={() => onCancel?.(item)}
                  >
                    {actingQueueId === item.id ? "Memproses..." : "Cancel"}
                  </Button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}