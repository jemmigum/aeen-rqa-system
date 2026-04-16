import type { UserReward } from "@/types/reward";

export function RewardUnlockBanner({
  unlockedNow,
}: {
  unlockedNow: UserReward[];
}) {
  if (unlockedNow.length === 0) {
    return null;
  }

  return (
    <div className="rounded-[24px] border border-green-200 bg-green-50 p-5">
      <p className="text-sm font-semibold text-green-700">Bonus Baru Terbuka</p>
      <div className="mt-3 space-y-2">
        {unlockedNow.map((item) => (
          <div
            key={item.id}
            className="rounded-[16px] border border-green-200 bg-white p-4"
          >
            <p className="font-semibold text-green-700">🎉 {item.rewardName}</p>
            <p className="mt-1 text-sm text-green-700/90">
              Bonus ini terbuka karena pembayaran Anda sudah mencapai {item.requiredMonths} bulan.
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}