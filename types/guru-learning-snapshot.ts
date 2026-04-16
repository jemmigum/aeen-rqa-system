export type LearningQuality =
  | "excellent"
  | "good"
  | "fair"
  | "needs_improvement"
  | "unknown";

export type RecommendedNextAction =
  | "continue"
  | "repeat"
  | "murajaah_first"
  | "review_first"
  | "start_first_record";

export type StudentLearningSnapshot = {
  id: string;
  studentId: string;
  studentName: string;

  lastSessionDate: string;
  lastScheduledDay: string;
  lastScheduledTime: string;

  lastTeacherId: string;
  lastTeacherName: string;

  lastClassId: string;
  lastClassName: string;

  lastProgram: string;

  lastTahfizhSurah: string;
  lastTahfizhAyahFrom: string;
  lastTahfizhAyahTo: string;
  lastTahfizhQuality: LearningQuality;
  lastTahfizhNote: string;

  lastMurajaahSummary: string;
  lastMurajaahTotalMinutes: number;
  lastMurajaahPages: number[];

  lastAttendanceStatus: string;
  lastLearningStatus: string;

  recommendedNextAction: RecommendedNextAction;
  recommendedLabel: string;
  recommendedAyahStart: string;
  recommendedAyahEnd: string;

  daysSinceLastSession: number | null;

  snapshotSource: "history" | "manual" | "bootstrap";
  snapshotUpdatedAt: string;
  createdAt: string;
};

export type StudentLearningHistoryItem = {
  id: string;
  studentId: string;
  studentName: string;

  classId: string;
  className: string;
  program: string;

  teacherId: string;
  teacherName: string;

  sessionDate: string;
  scheduledDay: string;
  scheduledTime: string;

  attendanceStatus: string;
  learningStatus: string;

  tahfizh?: {
    surah: string;
    ayahFrom: string;
    ayahTo: string;
    quality: string;
    note: string;
  };

  murajaahEntries: Array<{
    page: number;
    durationMinutes: number;
    quality: string;
    note: string;
  }>;

  note: string;
  reportId: string;
  reportSubmittedAt: string;
  createdAt: string;
};

export type StudentLearningHistoryList = {
  items: StudentLearningHistoryItem[];
  total: number;
};

export type BatchStudentLearningSnapshotMap = Record<
  string,
  StudentLearningSnapshot | null
>;