export type EngineScheduledSession = {
  id: string;
  classId: string;
  teacherId: string;
  studentCount: number;

  scheduledAt: string;
  zoomLink: string;

  status: "scheduled" | "completed" | "missed";
};