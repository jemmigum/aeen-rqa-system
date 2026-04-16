import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { StatusPill } from "@/components/data-table/status-pill";

type DecisionListItem = {
  id: string;
  title: string;
  subtitle?: string;
  reason: string;
  recommendation: string;
  priority: string;
};

export function DecisionListCard({
  eyebrow,
  title,
  description,
  items,
  emptyText,
}: {
  eyebrow: string;
  title: string;
  description: string;
  items: DecisionListItem[];
  emptyText: string;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">{emptyText}</p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-[20px] border border-[var(--border)] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">{item.title}</p>
                  {item.subtitle ? (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      {item.subtitle}
                    </p>
                  ) : null}
                </div>

                <StatusPill value={item.priority} />
              </div>

              <p className="mt-3 text-sm leading-6 text-[var(--muted-foreground)]">
                {item.reason}
              </p>

              <div className="mt-3 rounded-[16px] bg-[var(--muted)] p-3">
                <p className="text-xs font-semibold text-[var(--muted-foreground)]">
                  Rekomendasi
                </p>
                <p className="mt-1 text-sm leading-6">{item.recommendation}</p>
              </div>
            </div>
          ))
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}