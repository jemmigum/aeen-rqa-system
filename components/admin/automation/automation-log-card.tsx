import type { AutomationLogItem } from "@/types/automation";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function AutomationLogCard({
  items,
}: {
  items: AutomationLogItem[];
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Logs"
        title="Automation Logs"
        description="Hasil proses automation terakhir."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada automation logs.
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
                    {item.ruleType}
                  </p>
                </div>

                <StatusPill value={item.status} />
              </div>

              <p className="mt-3 text-sm leading-6">{item.message}</p>
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                {formatDateTime(item.createdAt)}
              </p>
            </div>
          ))
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}