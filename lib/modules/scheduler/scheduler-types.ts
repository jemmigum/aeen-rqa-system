export type ScheduleRule = {
  id: string;
  classId: string;
  teacherId?: string;
  dayOfWeek: number; // 0-6
  startTime: string; // "08:00"
  durationMinutes: number;
  zoomLink?: string;
  isActive: boolean;
};

export type GeneratedSession = {
  id: string;
  classId: string;
  teacherId?: string;
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  zoomLink?: string;
};