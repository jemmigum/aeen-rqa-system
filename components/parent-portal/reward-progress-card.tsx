import {
  PremiumCard,
  PremiumCardBody,
  PremiumCardHeader,
} from "@/components/dashboard/premium/premium-card";

export function RewardProgressCard(props: {
  paidMonths: number;
  nextTargetName: string;
  nextTargetMonths: number | null;
  progressToNextPercent: number;
  unlockedCount: number;
}) {
  return (
    <PremiumCard>
      <PremiumCardHeader
        eyebrow="Reward Progress"
        title="Progress Bonus"
        description="Semakin banyak bulan dibayar, semakin besar bonus yang terbuka."
      />
      <PremiumCardBody className="space-y-4">
        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
          <p className="text-sm text-[var(--muted-foreground)]">Pembayaran terhitung</p>
          <p className="mt-2 text-3xl font-semibold">{props.paidMonths} bulan</p>
        </div>

        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
          <p className="text-sm text-[var(--muted-foreground)]">Bonus berikutnya</p>
          <p className="mt-2 text-lg font-semibold">{props.nextTargetName}</p>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            {props.nextTargetMonths
              ? `Target unlock di ${props.nextTargetMonths} bulan`
              : "Semua bonus sudah terbuka"}
          </p>
        </div>

        <div className="rounded-[20px] border border-[var(--border)] bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[var(--muted-foreground)]">Progress ke target berikutnya</p>
            <p className="text-sm font-semibold">{props.progressToNextPercent}%</p>
          </div>

          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[var(--muted)]">
            <div
              className="h-full rounded-full bg-[var(--brand-primary,#25869a)]"
              style={{ width: `${props.progressToNextPercent}%` }}
            />
          </div>

          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            Bonus terbuka saat ini: {props.unlockedCount}
          </p>
        </div>
      </PremiumCardBody>
    </PremiumCard>
  );
}