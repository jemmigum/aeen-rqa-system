export type RewardType = "ebook" | "webinar" | "ecourse";

export type RewardTierStatus = "locked" | "unlocked";

export type RewardDefinition = {
  id: string;
  name: string;
  type: RewardType;
  requiredMonths: number;
  description: string;
  deliverableLabel: string;
  assetUrl?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type UserReward = {
  id: string;
  studentId: string;
  rewardId: string;
  rewardType: RewardType;
  rewardName: string;
  requiredMonths: number;
  unlockedAt: string;
  source: "payment";
  status: "active";
  assetUrl?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type RewardTierView = RewardDefinition & {
  status: RewardTierStatus;
  unlockedAt?: string;
  progressMonths: number;
  remainingMonths: number;
  isNextTarget: boolean;
};

export type StudentRewardOverview = {
  studentId: string;
  paidMonths: number;
  unlockedCount: number;
  nextTargetMonths: number | null;
  nextTargetName: string;
  progressToNextPercent: number;
  tiers: RewardTierView[];
  unlockedRewards: UserReward[];
};

export type StudentRewardOverviewResponse = {
  ok: boolean;
  overview: StudentRewardOverview;
};

export type RewardSyncResponse = {
  ok: boolean;
  message: string;
  overview: StudentRewardOverview;
  unlockedNow: UserReward[];
};

export type RewardListResponse = {
  ok: boolean;
  rewards: RewardDefinition[];
};