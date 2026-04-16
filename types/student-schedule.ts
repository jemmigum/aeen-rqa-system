export type StudentProgramCode = "RQA" | "Lite" | "TNO" | "OSHA";

export type StudentScheduleAssignment = {
  id: string;

  studentId: string;
  studentName: string;

  program: StudentProgramCode;
  slotIndex: number;

  day: string;
  time: string;

  teacherId: string;
  teacherName: string;

  zoomOwnerType: "teacher";
  zoomOwnerId: string;
  zoomLink: string;

  isActive: boolean;
  effectiveStartDate: string;
  effectiveEndDate: string;

  updatedBy: string;
  updatedAt: string;
  createdAt: string;
};

export type EditableStudentScheduleSlot = {
  slotIndex: number;
  day: string;
  time: string;
  teacherId: string;
};

export type StudentScheduleBundle = {
  studentId: string;
  assignments: StudentScheduleAssignment[];
};

export type SaveStudentSchedulePayload = {
  studentId: string;
  studentName: string;
  program: StudentProgramCode;
  slots: EditableStudentScheduleSlot[];
  updatedBy?: string;
};