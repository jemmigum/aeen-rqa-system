import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

export function ParentInsightCard(props: {
  eyebrow: string;
  title: string;
  description: string;
  items: Array<{
    label: string;
    value: string;
    helper?: string;
  }>;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow={props.eyebrow}
        title={props.title}
        description={props.description}
      />
      <PremiumCardBody className="space-y-3">
        {props.items.map((item) => (
          <div
            key={`${item.label}-${item.value}`}
            className="rounded-[20px] border border-[var(--border)] bg-white p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-[var(--muted-foreground)]">{item.label}</p>
                {item.helper ? (
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {item.helper}
                  </p>
                ) : null}
              </div>
              <p className="text-right text-base font-semibold">{item.value}</p>
            </div>
          </div>
        ))}
      </PremiumCardBody>
    </PremiumCard>
  );
}