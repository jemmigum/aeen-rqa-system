import type {
  MurajaahInsightType,
  MurajaahLevel,
  MurajaahPageInsight,
} from "@/types/murajaah-insight";

type RawMurajaahLog = Record<string, unknown>;

function toNumber(value: unknown) {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toIso(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
    return value;
  }

  if (
    value &&
    typeof value === "object" &&
    "toDate" in (value as Record<string, unknown>) &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }

  return "";
}

function daysSince(iso?: string) {
  if (!iso) return 999;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 999;

  const now = new Date();
  const diff = now.getTime() - date.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

export function getMurajaahLevel(totalMinutes: number): MurajaahLevel {
  if (totalMinutes >= 300) return "mutqin";
  if (totalMinutes >= 120) return "qawi";
  if (totalMinutes >= 60) return "jayyid";
  if (totalMinutes >= 20) return "bidayah";
  return "daif";
}

export function getMurajaahLevelLabel(level: MurajaahLevel) {
  if (level === "daif") return "Daif";
  if (level === "bidayah") return "Bidayah";
  if (level === "jayyid") return "Jayyid";
  if (level === "qawi") return "Qawi";
  return "Mutqin";
}

export function getMurajaahInsightLabel(value: MurajaahInsightType) {
  if (value === "needs_today_focus") return "Fokus Hari Ini";
  if (value === "maintain_routine") return "Jaga Ritme";
  return "Mulai Melemah";
}

function getPageFromLog(log: RawMurajaahLog) {
  return toNumber(
    log.page ||
      log.pageNumber ||
      log.targetPage ||
      log.startPage ||
      log.halaman ||
      0
  );
}

function getMinutesFromLog(log: RawMurajaahLog) {
  return toNumber(
    log.totalMinutes ||
      log.minutes ||
      log.durationMinutes ||
      log.repeatMinutes ||
      log.durasi ||
      0
  );
}

function getReviewedAtFromLog(log: RawMurajaahLog) {
  return toIso(log.createdAt || log.updatedAt || log.date || log.reviewedAt || "");
}

function buildRecommendation(params: {
  page: number;
  level: MurajaahLevel;
  insight: MurajaahInsightType;
  daysSinceLastReview: number;
}) {
  const { page, level, insight, daysSinceLastReview } = params;

  if (insight === "needs_today_focus") {
    if (level === "daif") {
      return `Fokus murajaah hari ini: halaman ${page}. Ulang segera agar tidak hilang.`;
    }

    return `Halaman ${page} sudah terlalu lama tidak diulang (${daysSinceLastReview} hari). Prioritaskan hari ini.`;
  }

  if (insight === "starting_to_decay") {
    return `Halaman ${page} sebelumnya kuat, tetapi mulai melemah karena jeda murajaah terlalu lama.`;
  }

  if (level === "mutqin") {
    return `Halaman ${page} sudah mutqin. Cukup masuk rotasi bulanan.`;
  }

  if (level === "qawi") {
    return `Halaman ${page} sudah qawi. Jaga dengan rotasi mingguan.`;
  }

  if (level === "jayyid") {
    return `Halaman ${page} sudah jayyid. Jaga ritme 2–3 hari sekali.`;
  }

  return `Halaman ${page} masih berkembang. Jaga murajaah rutin.`;
}

function resolveInsight(params: {
  level: MurajaahLevel;
  repeatCount: number;
  daysSinceLastReview: number;
}): MurajaahInsightType {
  const { level, repeatCount, daysSinceLastReview } = params;

  if (level === "daif") {
    return "needs_today_focus";
  }

  if (repeatCount <= 2) {
    return "needs_today_focus";
  }

  if ((level === "qawi" || level === "mutqin") && daysSinceLastReview >= 5) {
    return "starting_to_decay";
  }

  if (daysSinceLastReview >= 4) {
    return "needs_today_focus";
  }

  return "maintain_routine";
}

export function buildMurajaahInsights(
  logs: RawMurajaahLog[]
): MurajaahPageInsight[] {
  const pageMap = new Map<
    number,
    {
      totalMinutes: number;
      repeatCount: number;
      lastReviewedAt?: string;
    }
  >();

  for (const log of logs) {
    const page = getPageFromLog(log);
    const minutes = getMinutesFromLog(log);
    const reviewedAt = getReviewedAtFromLog(log);

    if (page <= 0) continue;

    const existing = pageMap.get(page);

    if (!existing) {
      pageMap.set(page, {
        totalMinutes: minutes,
        repeatCount: 1,
        lastReviewedAt: reviewedAt,
      });
      continue;
    }

    const nextLastReviewedAt =
      reviewedAt &&
      (!existing.lastReviewedAt ||
        String(reviewedAt).localeCompare(String(existing.lastReviewedAt), "id") > 0)
        ? reviewedAt
        : existing.lastReviewedAt;

    pageMap.set(page, {
      totalMinutes: existing.totalMinutes + minutes,
      repeatCount: existing.repeatCount + 1,
      lastReviewedAt: nextLastReviewedAt,
    });
  }

  return Array.from(pageMap.entries())
    .map(([page, value]) => {
      const level = getMurajaahLevel(value.totalMinutes);
      const days = daysSince(value.lastReviewedAt);
      const insight = resolveInsight({
        level,
        repeatCount: value.repeatCount,
        daysSinceLastReview: days,
      });

      return {
        page,
        totalMinutes: value.totalMinutes,
        repeatCount: value.repeatCount,
        level,
        levelLabel: getMurajaahLevelLabel(level),
        lastReviewedAt: value.lastReviewedAt,
        daysSinceLastReview: days,
        insight,
        insightLabel: getMurajaahInsightLabel(insight),
        recommendation: buildRecommendation({
          page,
          level,
          insight,
          daysSinceLastReview: days,
        }),
      };
    })
    .sort((a, b) => a.page - b.page);
}

export function buildMurajaahRecommendationPayload(
  studentId: string,
  logs: RawMurajaahLog[]
) {
  const insights = buildMurajaahInsights(logs);

  const focusToday = [...insights]
    .filter((item) => item.insight === "needs_today_focus")
    .sort((a, b) => {
      if (a.totalMinutes !== b.totalMinutes) {
        return a.totalMinutes - b.totalMinutes;
      }

      return b.daysSinceLastReview - a.daysSinceLastReview;
    })
    .slice(0, 7);

  const weakest = [...insights]
    .sort((a, b) => {
      if (a.totalMinutes !== b.totalMinutes) {
        return a.totalMinutes - b.totalMinutes;
      }
      return a.repeatCount - b.repeatCount;
    })
    .slice(0, 7);

  const strongest = [...insights]
    .sort((a, b) => {
      if (a.totalMinutes !== b.totalMinutes) {
        return b.totalMinutes - a.totalMinutes;
      }
      return b.repeatCount - a.repeatCount;
    })
    .slice(0, 7);

  const decayAlerts = [...insights]
    .filter((item) => item.insight === "starting_to_decay")
    .sort((a, b) => b.daysSinceLastReview - a.daysSinceLastReview)
    .slice(0, 7);

  return {
    ok: true as const,
    studentId,
    insights,
    focusToday,
    weakest,
    strongest,
    decayAlerts,
    summary: {
      totalTrackedPages: insights.length,
      daifCount: insights.filter((item) => item.level === "daif").length,
      bidayahCount: insights.filter((item) => item.level === "bidayah").length,
      jayyidCount: insights.filter((item) => item.level === "jayyid").length,
      qawiCount: insights.filter((item) => item.level === "qawi").length,
      mutqinCount: insights.filter((item) => item.level === "mutqin").length,
    },
  };
}