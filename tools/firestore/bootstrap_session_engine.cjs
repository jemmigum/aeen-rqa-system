const { TENANT_ID, getDb, tenantDoc } = require("./_shared.cjs");

async function main() {
  console.log("=== BOOTSTRAP SESSION ENGINE ===");
  console.log("Tenant:", TENANT_ID);

  const db = getDb();
  const now = new Date().toISOString();

  const metaDocs = [
    { collection: "sessionReports", id: "_meta", label: "Session reports meta" },
    { collection: "attendanceLogs", id: "_meta", label: "Attendance logs meta" },
    { collection: "teacherTeachingLogs", id: "_meta", label: "Teacher teaching logs meta" },
    { collection: "teacherReportingStats", id: "_meta", label: "Teacher reporting stats meta" },
    { collection: "tahfizhLogs", id: "_meta", label: "Tahfizh logs meta" },
    { collection: "murajaahLogs", id: "_meta", label: "Murajaah logs meta" }
  ];

  const batch = db.batch();

  metaDocs.forEach((item) => {
    const ref = db.doc(tenantDoc(item.collection, item.id));
    batch.set(
      ref,
      {
        isMeta: true,
        label: item.label,
        tenantId: TENANT_ID,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
  });

  await batch.commit();

  console.log("Session engine collections bootstrapped: OK");
}

main().catch((error) => {
  console.error("Bootstrap session engine gagal:");
  console.error(error.message);
  process.exit(1);
});