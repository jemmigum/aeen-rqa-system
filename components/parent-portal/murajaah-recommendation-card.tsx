import type { MurajaahPageInsight } from "@/types/murajaah-insight";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { MurajaahLevelBadge } from "@/components/parent-portal/murajaah-level-badge";

export function MurajaahRecommendationCard({
  items,
}: {
  items: MurajaahPageInsight[];
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Recommendation"
        title="Fokus Murajaah Hari Ini"
        description="Halaman yang harus diprioritaskan hari ini agar hafalan tidak turun."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada halaman yang masuk fokus hari ini.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={`focus-${item.page}`}
              className="rounded-[20px] border border-[var(--border)] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">Halaman {item.page}</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    {item.recommendation}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                    {item.totalMinutes} menit • {item.repeatCount}x ulang • {item.daysSinceLastReview} hari sejak terakhir murajaah
                  </p>
                </div>

                <MurajaahLevelBadge level={item.level} />
              </div>
            </div>
          ))
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}