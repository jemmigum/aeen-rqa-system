import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

type GrowthListItem = {
  id: string;
  title: string;
  subtitle?: string;
  status?: string;
  helper?: string;
};

export function GrowthListCard({
  eyebrow,
  title,
  description,
  items,
  emptyText,
}: {
  eyebrow: string;
  title: string;
  description: string;
  items: GrowthListItem[];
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
                  {item.helper ? (
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                      {item.helper}
                    </p>
                  ) : null}
                </div>

                {item.status ? (
                  <span className="rounded-full bg-[var(--muted)] px-3 py-1 text-xs font-semibold">
                    {item.status}
                  </span>
                ) : null}
              </div>
            </div>
          ))
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}