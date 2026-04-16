export type TeacherRecord = {
  id: string;
  teacherName: string;
  teacherCode?: string;

  zoomLink?: string;
  zoomMeetingId?: string;
  zoomPasscode?: string;

  availableDays?: string[];
  availableTimes?: string[];

  isActive?: boolean;

  updatedBy?: string;
  updatedAt?: string;
  createdAt?: string;
};