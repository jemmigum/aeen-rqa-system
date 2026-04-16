import type { MurajaahPageInsight } from "@/types/murajaah-insight";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { MurajaahLevelBadge } from "@/components/parent-portal/murajaah-level-badge";

export function MurajaahDecayAlertCard({
  items,
}: {
  items: MurajaahPageInsight[];
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Decay Alert"
        title="Halaman Mulai Melemah"
        description="Halaman yang sebelumnya sudah kuat, tetapi mulai turun karena terlalu lama tidak diulang."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada alert halaman mulai melemah.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={`decay-${item.page}`}
              className="rounded-[20px] border border-[var(--border)] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">Halaman {item.page}</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    {item.recommendation}
                  </p>
                  <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                    Level saat ini: {item.levelLabel} • terakhir diulang {item.daysSinceLastReview} hari lalu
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