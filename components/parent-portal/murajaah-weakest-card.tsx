import type { MurajaahPageInsight } from "@/types/murajaah-insight";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { MurajaahLevelBadge } from "@/components/parent-portal/murajaah-level-badge";

export function MurajaahWeakestCard({
  items,
}: {
  items: MurajaahPageInsight[];
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Weakest Pages"
        title="Ranking Halaman Terlemah"
        description="Halaman yang paling rawan lupa dan harus segera masuk prioritas murajaah."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada data halaman terlemah.
          </p>
        ) : (
          items.map((item, index) => (
            <div
              key={`weak-${item.page}`}
              className="rounded-[20px] border border-[var(--border)] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold">
                    #{index + 1} • Halaman {item.page}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                    {item.totalMinutes} menit • {item.repeatCount}x ulang
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                    {item.recommendation}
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