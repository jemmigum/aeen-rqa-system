export type SessionReportStatus = "draft" | "submitted";
export type TeacherTeachingStatus = "taught" | "cancelled" | "standby";
export type ReportDisciplineStatus = "on_time" | "late" | "missing";

export type SessionStudentAttendanceStatus =
  | "present"
  | "absent_excused"
  | "absent_unexcused"
  | "late_join";

export type SessionStudentLearningStatus =
  | "reported"
  | "present_no_setoran"
  | "absent";

export type TahfizhEntry = {
  surah: string;
  ayahFrom: number | string;
  ayahTo: number | string;
  quality?: string;
  note?: string;
};

export type MurajaahEntry = {
  page: number | string;
  durationMinutes: number;
  quality?: string;
  note?: string;
};

export type SessionStudentReportRecord = {
  studentId: string;
  studentName: string;
  attendanceStatus: SessionStudentAttendanceStatus;
  learningStatus: SessionStudentLearningStatus;
  presentButNoSetoran: boolean;

  tahfizhFilled: boolean;
  tahsinFilled: boolean;
  murajaahFilled: boolean;

  tahfizh?: TahfizhEntry;
  murajaahEntries?: MurajaahEntry[];

  absenceReason?: string;
  note?: string;

  createdAt?: string;
  updatedAt?: string;
};

export type SessionReportRecord = {
  id: string;

  classId: string;
  className: string;

  teacherId: string;
  teacherName: string;

  scheduledDate: string;
  scheduledDay: string;
  scheduledTime: string;
  scheduledStartAt: string;
  scheduledEndAt: string;

  reportSubmittedAt: string;
  reportDeadlineAt: string;

  reportStatus: SessionReportStatus;
  reportDisciplineStatus: ReportDisciplineStatus;
  reportDelayHours: number;

  totalStudentsPlanned: number;
  totalStudentsReported: number;
  totalStudentsPresent: number;
  totalStudentsAbsent: number;
  totalPresentNoSetoran: number;

  teacherTeachingStatus: TeacherTeachingStatus;
  honorEligible: boolean;
  honorUnitCount: number;

  notes?: string;

  createdAt?: string;
  updatedAt?: string;
};

export type SessionReportBundle = {
  report: SessionReportRecord;
  students: SessionStudentReportRecord[];
};

export type TeacherReportingStat = {
  teacherId: string;
  teacherName: string;

  totalSessionsScheduled: number;
  totalReportsSubmitted: number;
  totalReportsOnTime: number;
  totalReportsLate: number;
  totalReportsMissing: number;

  totalHonorEligibleSessions: number;
  totalHonorPendingSessions: number;
  totalHonorUnitsEligible: number;
  totalHonorUnitsPending: number;

  reportingComplianceRate: number;
  onTimeRate: number;
  averageDelayHours: number;

  updatedAt: string;
};