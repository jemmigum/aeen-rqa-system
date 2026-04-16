import type {
  LearningQuality,
  RecommendedNextAction,
  StudentLearningHistoryItem,
  StudentLearningSnapshot,
} from "@/types/guru-learning-snapshot";

function nowIso() {
  return new Date().toISOString();
}

function normalizeIsoDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

function daysDiffFromNow(isoDate?: string) {
  if (!isoDate) return null;

  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  return Math.max(0, Math.floor(diffMs / 86400000));
}

export function normalizeLearningQuality(raw?: string): LearningQuality {
  const value = String(raw || "")
    .trim()
    .toLowerCase();

  if (
    value === "excellent" ||
    value === "mumtaz" ||
    value === "sangat baik" ||
    value === "lancar"
  ) {
    return "excellent";
  }

  if (
    value === "good" ||
    value === "baik" ||
    value === "jayyid" ||
    value === "bagus"
  ) {
    return "good";
  }

  if (
    value === "fair" ||
    value === "cukup" ||
    value === "jayyid jiddan" ||
    value === "sedang"
  ) {
    return "fair";
  }

  if (
    value === "needs_improvement" ||
    value === "perlu perbaikan" ||
    value === "kurang" ||
    value === "lemah"
  ) {
    return "needs_improvement";
  }

  return "unknown";
}

export function buildMurajaahSummary(
  entries: StudentLearningHistoryItem["murajaahEntries"],
) {
  if (!entries.length) {
    return {
      summary: "",
      totalMinutes: 0,
      pages: [] as number[],
    };
  }

  const totalMinutes = entries.reduce(
    (sum, item) => sum + Number(item.durationMinutes || 0),
    0,
  );

  const pages = entries
    .map((item) => Number(item.page || 0))
    .filter((page) => Number.isFinite(page) && page > 0);

  const summary =
    pages.length > 0
      ? `Hal. ${pages.join(", ")} • ${totalMinutes} menit`
      : `${totalMinutes} menit`;

  return {
    summary,
    totalMinutes,
    pages,
  };
}

export function buildRecommendedNextAction(params: {
  quality: LearningQuality;
  lastSessionDate?: string;
  ayahFrom?: string;
  ayahTo?: string;
}): {
  action: RecommendedNextAction;
  label: string;
  recommendedAyahStart: string;
  recommendedAyahEnd: string;
} {
  const daysSinceLastSession = daysDiffFromNow(params.lastSessionDate);
  const ayahFrom = String(params.ayahFrom || "").trim();
  const ayahTo = String(params.ayahTo || "").trim();

  const nextAyahStart = (() => {
    const parsed = Number(ayahTo);
    if (!Number.isFinite(parsed) || parsed <= 0) return "";
    return String(parsed + 1);
  })();

  if (!ayahFrom || !ayahTo) {
    return {
      action: "start_first_record",
      label: "Belum ada posisi tahfizh yang valid",
      recommendedAyahStart: "",
      recommendedAyahEnd: "",
    };
  }

  if (params.quality === "needs_improvement") {
    return {
      action: "murajaah_first",
      label: `Murajaah dulu ${ayahFrom}–${ayahTo} sebelum lanjut`,
      recommendedAyahStart: ayahFrom,
      recommendedAyahEnd: ayahTo,
    };
  }

  if ((daysSinceLastSession ?? 0) >= 14) {
    return {
      action: "review_first",
      label: `Review dulu ${ayahFrom}–${ayahTo} karena jeda sudah lama`,
      recommendedAyahStart: ayahFrom,
      recommendedAyahEnd: ayahTo,
    };
  }

  if ((daysSinceLastSession ?? 0) >= 7) {
    return {
      action: "review_first",
      label: `Review dulu ${ayahFrom}–${ayahTo} sebelum lanjut`,
      recommendedAyahStart: ayahFrom,
      recommendedAyahEnd: ayahTo,
    };
  }

  if (params.quality === "fair") {
    return {
      action: "repeat",
      label: `Ulang ${ayahFrom}–${ayahTo} dulu`,
      recommendedAyahStart: ayahFrom,
      recommendedAyahEnd: ayahTo,
    };
  }

  if (params.quality === "excellent" || params.quality === "good") {
    return {
      action: "continue",
      label: nextAyahStart
        ? `Lanjut ke ayat ${nextAyahStart}`
        : "Lanjut ke ayat berikutnya",
      recommendedAyahStart: nextAyahStart,
      recommendedAyahEnd: "",
    };
  }

  return {
    action: "review_first",
    label: `Review ${ayahFrom}–${ayahTo} dulu`,
    recommendedAyahStart: ayahFrom,
    recommendedAyahEnd: ayahTo,
  };
}

export function buildSnapshotFromHistory(
  item: StudentLearningHistoryItem | null,
): StudentLearningSnapshot | null {
  if (!item) return null;

  const tahfizh = item.tahfizh;
  const quality = normalizeLearningQuality(tahfizh?.quality);
  const murajaahSummary = buildMurajaahSummary(item.murajaahEntries);
  const recommendation = buildRecommendedNextAction({
    quality,
    lastSessionDate: item.sessionDate,
    ayahFrom: tahfizh?.ayahFrom,
    ayahTo: tahfizh?.ayahTo,
  });

  return {
    id: item.studentId,
    studentId: item.studentId,
    studentName: item.studentName || "",

    lastSessionDate: normalizeIsoDate(item.sessionDate),
    lastScheduledDay: item.scheduledDay || "",
    lastScheduledTime: item.scheduledTime || "",

    lastTeacherId: item.teacherId || "",
    lastTeacherName: item.teacherName || "",

    lastClassId: item.classId || "",
    lastClassName: item.className || "",

    lastProgram: item.program || "",

    lastTahfizhSurah: tahfizh?.surah || "",
    lastTahfizhAyahFrom: tahfizh?.ayahFrom || "",
    lastTahfizhAyahTo: tahfizh?.ayahTo || "",
    lastTahfizhQuality: quality,
    lastTahfizhNote: tahfizh?.note || "",

    lastMurajaahSummary: murajaahSummary.summary,
    lastMurajaahTotalMinutes: murajaahSummary.totalMinutes,
    lastMurajaahPages: murajaahSummary.pages,

    lastAttendanceStatus: item.attendanceStatus || "",
    lastLearningStatus: item.learningStatus || "",

    recommendedNextAction: recommendation.action,
    recommendedLabel: recommendation.label,
    recommendedAyahStart: recommendation.recommendedAyahStart,
    recommendedAyahEnd: recommendation.recommendedAyahEnd,

    daysSinceLastSession: daysDiffFromNow(item.sessionDate),

    snapshotSource: "history",
    snapshotUpdatedAt: nowIso(),
    createdAt: nowIso(),
  };
}

export function createEmptySnapshot(params: {
  studentId: string;
  studentName?: string;
}): StudentLearningSnapshot {
  const now = nowIso();

  return {
    id: params.studentId,
    studentId: params.studentId,
    studentName: params.studentName || "",

    lastSessionDate: "",
    lastScheduledDay: "",
    lastScheduledTime: "",

    lastTeacherId: "",
    lastTeacherName: "",

    lastClassId: "",
    lastClassName: "",

    lastProgram: "",

    lastTahfizhSurah: "",
    lastTahfizhAyahFrom: "",
    lastTahfizhAyahTo: "",
    lastTahfizhQuality: "unknown",
    lastTahfizhNote: "",

    lastMurajaahSummary: "",
    lastMurajaahTotalMinutes: 0,
    lastMurajaahPages: [],

    lastAttendanceStatus: "",
    lastLearningStatus: "",

    recommendedNextAction: "start_first_record",
    recommendedLabel: "Belum ada histori belajar",
    recommendedAyahStart: "",
    recommendedAyahEnd: "",

    daysSinceLastSession: null,

    snapshotSource: "bootstrap",
    snapshotUpdatedAt: now,
    createdAt: now,
  };
}