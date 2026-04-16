import type {
  RewardDefinition,
  RewardTierView,
  StudentRewardOverview,
  UserReward,
} from "@/types/reward";

export const DEFAULT_REWARD_DEFINITIONS: RewardDefinition[] = [
  {
    id: "reward_ebook_1m",
    name: "Bonus Ebook",
    type: "ebook",
    requiredMonths: 1,
    description: "Unlock ebook setelah pembayaran setara 1 bulan.",
    deliverableLabel: "Akses Ebook",
    assetUrl: "",
  },
  {
    id: "reward_webinar_3m",
    name: "Bonus Webinar",
    type: "webinar",
    requiredMonths: 3,
    description: "Unlock webinar setelah pembayaran setara 3 bulan.",
    deliverableLabel: "Akses Webinar",
    assetUrl: "",
  },
  {
    id: "reward_ecourse_6m",
    name: "Bonus eCourse",
    type: "ecourse",
    requiredMonths: 6,
    description: "Unlock e-course setelah pembayaran setara 6 bulan.",
    deliverableLabel: "Akses eCourse",
    assetUrl: "",
  },
];

export function sortRewardsByMonths(rewards: RewardDefinition[]) {
  return [...rewards].sort((a, b) => a.requiredMonths - b.requiredMonths);
}

export function buildRewardTierViews(params: {
  rewards: RewardDefinition[];
  unlockedRewards: UserReward[];
  paidMonths: number;
}): RewardTierView[] {
  const sortedRewards = sortRewardsByMonths(params.rewards);
  const unlockedMap = new Map(
    params.unlockedRewards.map((item) => [item.rewardId, item])
  );

  const nextLockedReward = sortedRewards.find(
    (reward) => !unlockedMap.has(reward.id)
  );

  return sortedRewards.map((reward) => {
    const unlocked = unlockedMap.get(reward.id);
    const remainingMonths = Math.max(0, reward.requiredMonths - params.paidMonths);

    return {
      ...reward,
      status: unlocked ? "unlocked" : "locked",
      unlockedAt: unlocked?.unlockedAt || "",
      progressMonths: Math.min(params.paidMonths, reward.requiredMonths),
      remainingMonths,
      isNextTarget: !unlocked && nextLockedReward?.id === reward.id,
    };
  });
}

export function computeRewardOverview(params: {
  studentId: string;
  rewards: RewardDefinition[];
  unlockedRewards: UserReward[];
  paidMonths: number;
}): StudentRewardOverview {
  const tiers = buildRewardTierViews({
    rewards: params.rewards,
    unlockedRewards: params.unlockedRewards,
    paidMonths: params.paidMonths,
  });

  const nextTarget = tiers.find((item) => item.status === "locked");

  let progressToNextPercent = 100;

  if (nextTarget) {
    progressToNextPercent =
      nextTarget.requiredMonths > 0
        ? Math.min(
            100,
            Math.round((params.paidMonths / nextTarget.requiredMonths) * 100)
          )
        : 0;
  }

  return {
    studentId: params.studentId,
    paidMonths: params.paidMonths,
    unlockedCount: params.unlockedRewards.length,
    nextTargetMonths: nextTarget?.requiredMonths ?? null,
    nextTargetName: nextTarget?.name || "Semua bonus sudah terbuka",
    progressToNextPercent,
    tiers,
    unlockedRewards: [...params.unlockedRewards].sort((a, b) =>
      String(b.unlockedAt || "").localeCompare(String(a.unlockedAt || ""), "id")
    ),
  };
}

export function buildUserReward(params: {
  studentId: string;
  reward: RewardDefinition;
  unlockedAt: string;
}): UserReward {
  return {
    id: `${params.studentId}-${params.reward.id}`,
    studentId: params.studentId,
    rewardId: params.reward.id,
    rewardType: params.reward.type,
    rewardName: params.reward.name,
    requiredMonths: params.reward.requiredMonths,
    unlockedAt: params.unlockedAt,
    source: "payment",
    status: "active",
    assetUrl: params.reward.assetUrl || "",
    createdAt: params.unlockedAt,
    updatedAt: params.unlockedAt,
  };
}