import "server-only";

import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
  getServerNestedCollectionRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type {
  SessionReportBundle,
  SessionReportRecord,
  SessionStudentReportRecord,
  TeacherReportingStat,
} from "@/types/session-report";
import {
  buildAttendanceLogFromSession,
  buildMurajaahLogsFromSession,
  buildSessionReportRecord,
  buildTahfizhLogsFromSession,
  buildTeacherTeachingLogFromSession,
} from "@/lib/modules/session-reports/session-report-helpers";
import { buildTeacherReportingStats } from "@/lib/modules/teachers/teacher-reporting-helpers";
import { buildMurajaahHeatmapBundle } from "@/lib/modules/murajaah/murajaah-heatmap-helpers";

async function listCollectionDocs(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID
) {
  const ref = getServerCollectionRef(collectionName, tenantId);
  if (!ref) return [];

  const snapshot = await ref.limit(20000).get();
  return snapshot.docs.map((doc) => doc.data()).filter((item) => !item?.isMeta);
}

export async function listSessionReports(
  tenantId = DEFAULT_TENANT_ID
): Promise<SessionReportRecord[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const ref = getServerCollectionRef("sessionReports", tenantId);
  if (!ref) return [];

  try {
    const snapshot = await ref.orderBy("scheduledStartAt", "desc").limit(500).get();

    return snapshot.docs
      .map((doc) => doc.data() as SessionReportRecord)
      .filter(
        (item) => item.id !== "_meta" && !(item as { isMeta?: boolean }).isMeta
      );
  } catch {
    const snapshot = await ref.limit(500).get();

    return snapshot.docs
      .map((doc) => doc.data() as SessionReportRecord)
      .filter(
        (item) => item.id !== "_meta" && !(item as { isMeta?: boolean }).isMeta
      )
      .sort((a, b) =>
        String(b.scheduledStartAt || "").localeCompare(
          String(a.scheduledStartAt || ""),
          "id"
        )
      );
  }
}

export async function getSessionReportBundle(
  reportId: string,
  tenantId = DEFAULT_TENANT_ID
): Promise<SessionReportBundle | null> {
  if (!isAdminConfigured()) {
    return null;
  }

  const reportRef = getServerDocRef("sessionReports", reportId, tenantId);
  if (!reportRef) return null;

  const reportSnap = await reportRef.get();
  if (!reportSnap.exists) return null;

  const report = reportSnap.data() as SessionReportRecord;

  const studentsCollection = getServerNestedCollectionRef({
    tenantId,
    parentCollection: "sessionReports",
    parentId: reportId,
    childCollection: "students",
  });

  if (!studentsCollection) {
    return {
      report,
      students: [],
    };
  }

  const studentsSnap = await studentsCollection.get();

  const students = studentsSnap.docs.map(
    (doc) => doc.data() as SessionStudentReportRecord
  );

  return {
    report,
    students: students.sort((a, b) =>
      String(a.studentName || "").localeCompare(String(b.studentName || ""), "id")
    ),
  };
}

async function rebuildTeacherReportingStats(
  tenantId = DEFAULT_TENANT_ID
) {
  const allReports = await listSessionReports(tenantId);
  const teacherStats = buildTeacherReportingStats(allReports);

  await Promise.all(
    teacherStats.map(async (stat) => {
      const ref = getServerDocRef("teacherReportingStats", stat.teacherId, tenantId);
      if (!ref) return;
      await ref.set(stat, { merge: true });
    })
  );
}

async function rebuildMurajaahHeatmapForStudents(params: {
  tenantId?: string;
  studentIds: string[];
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;
  const uniqueStudentIds = Array.from(new Set(params.studentIds.filter(Boolean)));

  if (!uniqueStudentIds.length) return;

  const allMurajaahLogs = await listCollectionDocs("murajaahLogs", tenantId);

  for (const studentId of uniqueStudentIds) {
    const studentLogs = allMurajaahLogs.filter(
      (item) => item.studentId === studentId
    ) as {
      studentId: string;
      page?: number | string;
      pageFrom?: number | string;
      pageTo?: number | string;
      durationMinutes?: number;
      minutes?: number;
      date?: string;
      updatedAt?: string;
      createdAt?: string;
    }[];

    const heatmap = buildMurajaahHeatmapBundle({
      studentId,
      logs: studentLogs,
    });

    await Promise.all(
      heatmap.cells.map(async (cell) => {
        const ref = getServerDocRef("murajaahHeatmap", cell.id, tenantId);
        if (!ref) return;
        await ref.set(cell, { merge: true });
      })
    );
  }
}

export async function submitSessionReport(
  payload: {
    report: Omit<
      SessionReportRecord,
      | "reportDeadlineAt"
      | "reportDisciplineStatus"
      | "reportDelayHours"
      | "totalStudentsReported"
      | "totalStudentsPresent"
      | "totalStudentsAbsent"
      | "totalPresentNoSetoran"
      | "honorEligible"
      | "honorUnitCount"
      | "createdAt"
      | "updatedAt"
    >;
    students: SessionStudentReportRecord[];
  },
  tenantId = DEFAULT_TENANT_ID
) {
  const bundle = buildSessionReportRecord(payload);

  if (!isAdminConfigured()) {
    return {
      ok: true,
      mode: "mock" as const,
      data: bundle,
    };
  }

  const reportRef = getServerDocRef("sessionReports", bundle.report.id, tenantId);
  if (!reportRef) {
    return {
      ok: false,
      mode: "firestore" as const,
      data: bundle,
    };
  }

  await reportRef.set(bundle.report, { merge: true });

  const studentsCollection = getServerNestedCollectionRef({
    tenantId,
    parentCollection: "sessionReports",
    parentId: bundle.report.id,
    childCollection: "students",
  });

  if (studentsCollection) {
    await Promise.all(
      bundle.students.map(async (student) => {
        await studentsCollection.doc(student.studentId).set(student, {
          merge: true,
        });
      })
    );
  }

  const attendanceLogs = bundle.students.map((student) =>
    buildAttendanceLogFromSession({
      report: bundle.report,
      student,
    })
  );

  await Promise.all(
    attendanceLogs.map(async (item) => {
      const ref = getServerDocRef("attendanceLogs", item.id, tenantId);
      if (!ref) return;
      await ref.set(item, { merge: true });
    })
  );

  const teachingLog = buildTeacherTeachingLogFromSession(bundle.report);
  const teachingRef = getServerDocRef("teacherTeachingLogs", teachingLog.id, tenantId);
  if (teachingRef) {
    await teachingRef.set(teachingLog, { merge: true });
  }

  const tahfizhLogs = buildTahfizhLogsFromSession({
    report: bundle.report,
    students: bundle.students,
  });

  await Promise.all(
    tahfizhLogs.map(async (item) => {
      const ref = getServerDocRef("tahfizhLogs", item.id, tenantId);
      if (!ref) return;
      await ref.set(item, { merge: true });
    })
  );

  const murajaahLogs = buildMurajaahLogsFromSession({
    report: bundle.report,
    students: bundle.students,
  });

  await Promise.all(
    murajaahLogs.map(async (item) => {
      const ref = getServerDocRef("murajaahLogs", item.id, tenantId);
      if (!ref) return;
      await ref.set(item, { merge: true });
    })
  );

  await rebuildMurajaahHeatmapForStudents({
    tenantId,
    studentIds: bundle.students.map((student) => student.studentId),
  });

  await rebuildTeacherReportingStats(tenantId);

  return {
    ok: true,
    mode: "firestore" as const,
    data: bundle,
  };
}

export async function listTeacherReportingStats(
  tenantId = DEFAULT_TENANT_ID
): Promise<TeacherReportingStat[]> {
  if (!isAdminConfigured()) {
    return [];
  }

  const items = await listCollectionDocs("teacherReportingStats", tenantId);
  return items as TeacherReportingStat[];
}