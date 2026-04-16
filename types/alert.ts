export type AlertLevel = "info" | "warning" | "danger" | "critical";

export type AlertRecord = {
  id: string;
  sourceType: "student" | "class" | "invoice";
  sourceId: string;
  sourceName: string;
  level: AlertLevel;
  title: string;
  description: string;
  createdAt: string;
  isResolved: boolean;
};