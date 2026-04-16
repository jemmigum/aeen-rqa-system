import type { UpsellOffer } from "@/types/growth";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
import { Button } from "@/components/ui/button";

export function UpsellCard({
  items,
}: {
  items: UpsellOffer[];
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Upsell"
        title="Penawaran AEEN"
        description="Program lanjutan yang relevan untuk keluarga dan peserta."
      />
      <PremiumCardBody className="space-y-3">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">
            Belum ada offer aktif.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="rounded-[20px] border border-[var(--border)] bg-white p-4"
            >
              <p className="font-semibold">{item.title}</p>
              <p className="mt-1 text-sm leading-6 text-[var(--muted-foreground)]">
                {item.description}
              </p>
              <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                {item.priceLabel}
              </p>
              <div className="mt-3">
                <Button>{item.ctaLabel}</Button>
              </div>
            </div>
          ))
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}