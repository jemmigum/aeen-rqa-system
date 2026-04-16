import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

export function DecisionAlertCard({
  title,
  description,
  bullets,
}: {
  title: string;
  description: string;
  bullets: string[];
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Decision Logic"
        title={title}
        description={description}
      />
      <PremiumCardBody className="space-y-3">
        {bullets.map((bullet) => (
          <div
            key={bullet}
            className="rounded-[20px] border border-[var(--border)] bg-white p-4"
          >
            <p className="text-sm leading-6">{bullet}</p>
          </div>
        ))}
      </PremiumCardBody>
    </PremiumCard>
  );
}