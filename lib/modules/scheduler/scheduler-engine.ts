import { listScheduleRules } from "./scheduler-repository";
import { v4 as uuid } from "uuid";

export async function generateSessionsForNextDays(days = 7) {
  const rules = await listScheduleRules();

  const today = new Date();
  const sessions: any[] = [];

  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(today.getDate() + i);

    const day = date.getDay();

    for (const rule of rules) {
      if (!rule.isActive) continue;
      if (rule.dayOfWeek !== day) continue;

      sessions.push({
        id: uuid(),
        classId: rule.classId,
        teacherId: rule.teacherId,
        scheduledDate: date.toISOString().split("T")[0],
        scheduledTime: rule.startTime,
        durationMinutes: rule.durationMinutes,
        zoomLink: rule.zoomLink,
      });
    }
  }

  return sessions;
}