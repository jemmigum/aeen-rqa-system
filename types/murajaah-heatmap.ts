export type MurajaahSourceType = "teacher" | "student";

export type MurajaahMasteryLevel =
  | "Belum Lancar"
  | "Lancar"
  | "Hampir Mutqin"
  | "Mutqin";

export type MurajaahLogRecord = {
  id: string;
  studentId: string;
  studentName: string;

  sourceType: MurajaahSourceType;
  sourceContext: "session_report" | "student_self_log";

  classId?: string;
  className?: string;
  teacherId?: string;
  teacherName?: string;
  sessionReportId?: string;

  date: string;
  page: number;
  durationMinutes: number;
  quality?: string;
  note?: string;

  createdAt?: string;
  updatedAt?: string;
};

export type MurajaahHeatmapCell = {
  id: string;
  studentId: string;
  page: number;
  totalMinutes: number;
  totalLogs: number;
  lastReviewedAt: string;
  masteryLevel: MurajaahMasteryLevel;
};

export type StudentMurajaahHeatmapBundle = {
  studentId: string;
  totalPagesTracked: number;
  totalMinutes: number;
  cells: MurajaahHeatmapCell[];
};

export type SubmitStandaloneMurajaahPayload = {
  studentId: string;
  studentName: string;
  entries: {
    page: number;
    durationMinutes: number;
    quality?: string;
    note?: string;
    date?: string;
  }[];
};