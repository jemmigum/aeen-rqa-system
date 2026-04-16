export type MurajaahLevel =
  | "daif"
  | "bidayah"
  | "jayyid"
  | "qawi"
  | "mutqin";

export type MurajaahInsightType =
  | "needs_today_focus"
  | "maintain_routine"
  | "starting_to_decay";

export type MurajaahPageInsight = {
  page: number;
  totalMinutes: number;
  repeatCount: number;
  level: MurajaahLevel;
  levelLabel: string;
  lastReviewedAt?: string;
  daysSinceLastReview: number;
  insight: MurajaahInsightType;
  insightLabel: string;
  recommendation: string;
};

export type MurajaahRecommendationResponse = {
  ok: boolean;
  studentId: string;
  insights: MurajaahPageInsight[];
  focusToday: MurajaahPageInsight[];
  weakest: MurajaahPageInsight[];
  strongest: MurajaahPageInsight[];
  decayAlerts: MurajaahPageInsight[];
  summary: {
    totalTrackedPages: number;
    daifCount: number;
    bidayahCount: number;
    jayyidCount: number;
    qawiCount: number;
    mutqinCount: number;
  };
};