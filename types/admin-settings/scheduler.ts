export type SchedulerSettings = {
  defaultSessionDurationMinutes: number;
  autoAssignTeacher: boolean;

  minStudentsPerClass: number;
  maxStudentsPerClass: number;

  regroupThresholdLow: number;
  regroupThresholdHigh: number;

  autoMergeEnabled: boolean;
  autoSplitEnabled: boolean;

  updatedAt: string;
};