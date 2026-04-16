import type {
  SessionReportRecord,
  TeacherReportingStat,
} from "@/types/session-report";

function roundOne(value: number) {
  return Math.round(value * 10) / 10;
}

export function buildTeacherReportingStats(
  reports: SessionReportRecord[]
): TeacherReportingStat[] {
  const grouped = new Map<string, SessionReportRecord[]>();

  reports.forEach((report) => {
    const key = report.teacherId || "unknown-teacher";
    const list = grouped.get(key) || [];
    list.push(report);
    grouped.set(key, list);
  });

  return Array.from(grouped.entries())
    .map(([teacherId, items]) => {
      const teacherName = items[0]?.teacherName || teacherId;

      const totalSessionsScheduled = items.length;
      const totalReportsSubmitted = items.filter(
        (item) => item.reportStatus === "submitted"
      ).length;
      const totalReportsOnTime = items.filter(
        (item) => item.reportDisciplineStatus === "on_time"
      ).length;
      const totalReportsLate = items.filter(
        (item) => item.reportDisciplineStatus === "late"
      ).length;
      const totalReportsMissing = items.filter(
        (item) => item.reportDisciplineStatus === "missing"
      ).length;

      const totalHonorEligibleSessions = items.filter(
        (item) => item.honorEligible
      ).length;
      const totalHonorPendingSessions = items.filter(
        (item) => !item.honorEligible
      ).length;

      const totalHonorUnitsEligible = items
        .filter((item) => item.honorEligible)
        .reduce((acc, item) => acc + Number(item.honorUnitCount || 0), 0);

      const totalHonorUnitsPending = items
        .filter((item) => !item.honorEligible)
        .reduce((acc, item) => acc + Number(item.honorUnitCount || 0), 0);

      const reportingComplianceRate =
        totalSessionsScheduled > 0
          ? Math.round((totalReportsSubmitted / totalSessionsScheduled) * 100)
          : 0;

      const onTimeRate =
        totalReportsSubmitted > 0
          ? Math.round((totalReportsOnTime / totalReportsSubmitted) * 100)
          : 0;

      const lateItems = items.filter(
        (item) => item.reportDisciplineStatus === "late"
      );
      const lateDelaySum = lateItems.reduce(
        (acc, item) => acc + Number(item.reportDelayHours || 0),
        0
      );
      const averageDelayHours =
        lateItems.length > 0 ? roundOne(lateDelaySum / lateItems.length) : 0;

      return {
        teacherId,
        teacherName,
        totalSessionsScheduled,
        totalReportsSubmitted,
        totalReportsOnTime,
        totalReportsLate,
        totalReportsMissing,
        totalHonorEligibleSessions,
        totalHonorPendingSessions,
        totalHonorUnitsEligible,
        totalHonorUnitsPending,
        reportingComplianceRate,
        onTimeRate,
        averageDelayHours,
        updatedAt: new Date().toISOString(),
      };
    })
    .sort((a, b) => {
      const eligibleDiff = b.totalHonorUnitsEligible - a.totalHonorUnitsEligible;
      if (eligibleDiff !== 0) return eligibleDiff;

      return a.teacherName.localeCompare(b.teacherName, "id");
    });
}