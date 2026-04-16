export type EngineReminderItem = {
  id: string;
  userId: string;

  type: "class" | "payment" | "followup";

  message: string;
  scheduledAt: string;

  status: "pending" | "sent" | "failed";
  retryCount: number;
};