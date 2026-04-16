import type { RewardTierView } from "@/types/reward";
import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";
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

function rewardTypeLabel(type: RewardTierView["type"]) {
  if (type === "ebook") return "Ebook";
  if (type === "webinar") return "Webinar";
  return "eCourse";
}

export function RewardTierCard({
  item,
}: {
  item: RewardTierView;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow={rewardTypeLabel(item.type)}
        title={item.name}
        description={item.description}
      />
      <PremiumCardBody className="space-y-4">
        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[var(--muted-foreground)]">Status</p>
            <p
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                item.status === "unlocked"
                  ? "bg-green-100 text-green-700"
                  : item.isNextTarget
                  ? "bg-amber-100 text-amber-700"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {item.status === "unlocked"
                ? "Unlocked"
                : item.isNextTarget
                ? "Target Berikutnya"
                : "Locked"}
            </p>
          </div>

          <p className="mt-3 text-sm text-[var(--muted-foreground)]">
            Unlock di {item.requiredMonths} bulan pembayaran
          </p>

          {item.status === "unlocked" ? (
            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              Terbuka pada: {formatDateTime(item.unlockedAt)}
            </p>
          ) : (
            <p className="mt-2 text-xs text-[var(--muted-foreground)]">
              Kurang {item.remainingMonths} bulan lagi
            </p>
          )}
        </div>

        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[var(--muted-foreground)]">Progress</p>
            <p className="text-sm font-semibold">
              {item.progressMonths}/{item.requiredMonths} bulan
            </p>
          </div>

          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[var(--muted)]">
            <div
              className="h-full rounded-full bg-[var(--brand-primary,#25869a)]"
              style={{
                width: `${Math.min(
                  100,
                  Math.round((item.progressMonths / item.requiredMonths) * 100)
                )}%`,
              }}
            />
          </div>
        </div>

        {item.status === "unlocked" ? (
          item.assetUrl ? (
            <a href={item.assetUrl} target="_blank" rel="noreferrer">
              <Button className="w-full">
                Buka {item.deliverableLabel}
              </Button>
            </a>
          ) : (
            <Button className="w-full" disabled>
              {item.deliverableLabel} belum dihubungkan
            </Button>
          )
        ) : (
          <Button className="w-full" variant="secondary" disabled>
            Belum unlock
          </Button>
        )}
      </PremiumCardBody>
    </PremiumCard>
  );
}