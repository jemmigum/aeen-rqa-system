export type DecisionPriority = "low" | "medium" | "high" | "critical";

export type DecisionCategory =
  | "student_at_risk"
  | "class_merge"
  | "teacher_review"
  | "cashflow_risk"
  | "reporting_risk";

export type StudentAtRiskDecision = {
  studentId: string;
  studentName: string;
  classId?: string;
  className?: string;
  riskLevel: string;
  overdueInvoiceCount: number;
  outstandingAmount: number;
  criticalReminderCount: number;
  unreadNotificationCount: number;
  reason: string;
  recommendation: string;
  priority: DecisionPriority;
};

export type ClassMergeDecision = {
  classId: string;
  className: string;
  teacherId?: string;
  teacherName?: string;
  activeStudentCount: number;
  recentSessionCount: number;
  attendanceRate: number;
  reason: string;
  recommendation: string;
  priority: DecisionPriority;
};

export type TeacherReviewDecision = {
  teacherId: string;
  teacherName: string;
  assignedClassCount: number;
  lateReportCount: number;
  missingReportCount: number;
  highAbsentAlertCount: number;
  highNoSetoranAlertCount: number;
  totalAlertCount: number;
  reason: string;
  recommendation: string;
  priority: DecisionPriority;
};

export type DecisionOverview = {
  totalStudentsAtRisk: number;
  totalClassesToMerge: number;
  totalTeachersToReview: number;
  criticalStudentCount: number;
  criticalClassCount: number;
  criticalTeacherCount: number;
  totalOutstandingAmountAtRisk: number;
};

export type DecisionOverviewResponse = {
  ok: boolean;
  overview: DecisionOverview;
};

export type StudentsAtRiskResponse = {
  ok: boolean;
  items: StudentAtRiskDecision[];
};

export type ClassesToMergeResponse = {
  ok: boolean;
  items: ClassMergeDecision[];
};

export type TeachersToReviewResponse = {
  ok: boolean;
  items: TeacherReviewDecision[];
};