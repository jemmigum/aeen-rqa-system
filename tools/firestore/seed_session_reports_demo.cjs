const { TENANT_ID, getDb, tenantDoc } = require("./_shared.cjs");

async function main() {
  console.log("=== SEED SESSION REPORTS DEMO ===");
  console.log("Tenant:", TENANT_ID);

  const db = getDb();
  const now = new Date().toISOString();

  const report = {
    id: "REP-CLS-OSHA-SABTU-2026-03-25-2000",
    classId: "CLS-OSHA-SABTU-2000",
    className: "OSHA Sabtu 20.00 - 21.00",
    teacherId: "TCH-001",
    teacherName: "Ustadz Ahmad",
    scheduledDate: "2026-03-25",
    scheduledDay: "Sabtu",
    scheduledTime: "20.00 - 21.00",
    scheduledStartAt: "2026-03-25T13:00:00.000Z",
    scheduledEndAt: "2026-03-25T14:00:00.000Z",
    reportSubmittedAt: now,
    reportDeadlineAt: "2026-03-26T14:00:00.000Z",
    reportStatus: "submitted",
    reportDisciplineStatus: "on_time",
    reportDelayHours: 1,
    totalStudentsPlanned: 3,
    totalStudentsReported: 3,
    totalStudentsPresent: 2,
    totalStudentsAbsent: 1,
    totalPresentNoSetoran: 1,
    teacherTeachingStatus: "taught",
    honorEligible: true,
    honorUnitCount: 1,
    notes: "Sesi normal",
    createdAt: now,
    updatedAt: now,
  };

  const reportRef = db.doc(tenantDoc("sessionReports", report.id));
  await reportRef.set(report, { merge: true });

  const students = [
    {
      studentId: "OSID-25-0001",
      studentName: "Yudianto BS",
      attendanceStatus: "present",
      learningStatus: "reported",
      presentButNoSetoran: false,
      tahfizhFilled: true,
      tahsinFilled: false,
      murajaahFilled: true,
      tahfizh: {
        surah: "An-Naba",
        ayahFrom: 1,
        ayahTo: 10,
        quality: "Baik",
        note: "Lancar"
      },
      murajaah: {
        pageFrom: 582,
        pageTo: 583,
        durationMinutes: 15,
        quality: "Cukup",
        note: "Perlu penguatan"
      },
      note: "",
      createdAt: now,
      updatedAt: now,
    },
    {
      studentId: "OSID-25-0002",
      studentName: "Wita .",
      attendanceStatus: "present",
      learningStatus: "present_no_setoran",
      presentButNoSetoran: true,
      tahfizhFilled: false,
      tahsinFilled: false,
      murajaahFilled: false,
      note: "Hadir tetapi belum setor",
      createdAt: now,
      updatedAt: now,
    },
    {
      studentId: "OSID-25-0003",
      studentName: "Tien Astari",
      attendanceStatus: "absent_unexcused",
      learningStatus: "absent",
      presentButNoSetoran: false,
      tahfizhFilled: false,
      tahsinFilled: false,
      murajaahFilled: false,
      absenceReason: "Tanpa kabar",
      note: "",
      createdAt: now,
      updatedAt: now,
    }
  ];

  await Promise.all(
    students.map((student) =>
      reportRef.collection("students").doc(student.studentId).set(student, { merge: true })
    )
  );

  const attendanceLogs = students.map((student) => ({
    id: `${report.id}__${student.studentId}`,
    sessionReportId: report.id,
    classId: report.classId,
    className: report.className,
    teacherId: report.teacherId,
    teacherName: report.teacherName,
    studentId: student.studentId,
    studentName: student.studentName,
    sessionDate: report.scheduledDate,
    sessionStartAt: report.scheduledStartAt,
    sessionEndAt: report.scheduledEndAt,
    status: student.attendanceStatus,
    learningStatus: student.learningStatus,
    presentButNoSetoran: student.presentButNoSetoran,
    absenceReason: student.absenceReason || "",
    note: student.note || "",
    createdAt: now,
    updatedAt: now,
  }));

  await Promise.all(
    attendanceLogs.map((item) =>
      db.doc(tenantDoc("attendanceLogs", item.id)).set(item, { merge: true })
    )
  );

  const teachingLog = {
    id: report.id,
    sessionReportId: report.id,
    teacherId: report.teacherId,
    teacherName: report.teacherName,
    classId: report.classId,
    className: report.className,
    scheduledDate: report.scheduledDate,
    scheduledDay: report.scheduledDay,
    scheduledTime: report.scheduledTime,
    scheduledStartAt: report.scheduledStartAt,
    scheduledEndAt: report.scheduledEndAt,
    reportSubmittedAt: report.reportSubmittedAt,
    reportDisciplineStatus: report.reportDisciplineStatus,
    reportDelayHours: report.reportDelayHours,
    teacherTeachingStatus: report.teacherTeachingStatus,
    honorEligible: report.honorEligible,
    honorUnitCount: report.honorUnitCount,
    totalStudentsPresent: report.totalStudentsPresent,
    totalStudentsAbsent: report.totalStudentsAbsent,
    totalPresentNoSetoran: report.totalPresentNoSetoran,
    createdAt: now,
    updatedAt: now,
  };

  await db.doc(tenantDoc("teacherTeachingLogs", teachingLog.id)).set(teachingLog, {
    merge: true,
  });

  const tahfizhLog = {
    id: `${report.id}__OSID-25-0001`,
    sessionReportId: report.id,
    studentId: "OSID-25-0001",
    studentName: "Yudianto BS",
    classId: report.classId,
    className: report.className,
    teacherId: report.teacherId,
    teacherName: report.teacherName,
    date: report.scheduledDate,
    surah: "An-Naba",
    ayahFrom: 1,
    ayahTo: 10,
    quality: "Baik",
    note: "Lancar",
    createdAt: now,
    updatedAt: now,
  };

  await db.doc(tenantDoc("tahfizhLogs", tahfizhLog.id)).set(tahfizhLog, {
    merge: true,
  });

  const murajaahLog = {
    id: `${report.id}__OSID-25-0001`,
    sessionReportId: report.id,
    studentId: "OSID-25-0001",
    studentName: "Yudianto BS",
    classId: report.classId,
    className: report.className,
    teacherId: report.teacherId,
    teacherName: report.teacherName,
    date: report.scheduledDate,
    pageFrom: 582,
    pageTo: 583,
    durationMinutes: 15,
    quality: "Cukup",
    note: "Perlu penguatan",
    createdAt: now,
    updatedAt: now,
  };

  await db.doc(tenantDoc("murajaahLogs", murajaahLog.id)).set(murajaahLog, {
    merge: true,
  });

  const teacherReportingStat = {
    teacherId: "TCH-001",
    teacherName: "Ustadz Ahmad",
    totalSessionsScheduled: 1,
    totalReportsSubmitted: 1,
    totalReportsOnTime: 1,
    totalReportsLate: 0,
    totalReportsMissing: 0,
    reportingComplianceRate: 100,
    onTimeRate: 100,
    averageDelayHours: 1,
    updatedAt: now,
  };

  await db
    .doc(tenantDoc("teacherReportingStats", teacherReportingStat.teacherId))
    .set(teacherReportingStat, { merge: true });

  console.log("Session report demo seeded: OK");
}

main().catch((error) => {
  console.error("Seed session report demo gagal:");
  console.error(error.message);
  process.exit(1);
});