export type ReminderSettings = {
  enableClassReminder: boolean;
  enablePaymentReminder: boolean;

  classReminderHoursBefore: number;
  paymentReminderDaysBefore: number;

  retryCount: number;
  retryIntervalMinutes: number;

  useWhatsapp: boolean;

  updatedAt: string;
};