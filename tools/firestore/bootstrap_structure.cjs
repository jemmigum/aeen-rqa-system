const {
  TENANT_ID,
  getDb,
  tenantDoc
} = require("./_shared.cjs");

async function main() {
  console.log("=== BOOTSTRAP FIRESTORE STRUCTURE ===");
  console.log("Tenant:", TENANT_ID);

  const db = getDb();
  const now = new Date().toISOString();

  const tenantRef = db.doc(`tenants/${TENANT_ID}`);
  await tenantRef.set(
    {
      id: TENANT_ID,
      name: "AEEN Main",
      code: TENANT_ID,
      app: "AEEN Platform",
      environment: process.env.NEXT_PUBLIC_APP_ENV || "development",
      status: "active",
      createdAt: now,
      updatedAt: now
    },
    { merge: true }
  );

  const metaDocs = [
    { collection: "users", id: "_meta", label: "Users collection meta" },
    { collection: "students", id: "_meta", label: "Students collection meta" },
    { collection: "classes", id: "_meta", label: "Classes collection meta" },
    { collection: "enrollments", id: "_meta", label: "Enrollments collection meta" },
    { collection: "attendanceLogs", id: "_meta", label: "Attendance logs meta" },
    { collection: "tahfizhLogs", id: "_meta", label: "Tahfizh logs meta" },
    { collection: "murajaahLogs", id: "_meta", label: "Murajaah logs meta" },
    { collection: "invoices", id: "_meta", label: "Invoices collection meta" },
    { collection: "payments", id: "_meta", label: "Payments collection meta" },
    { collection: "reminderQueue", id: "_meta", label: "Reminder queue meta" },
    { collection: "alerts", id: "_meta", label: "Alerts meta" },
    { collection: "classHealthSnapshots", id: "_meta", label: "Class health snapshots meta" }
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
        updatedAt: now
      },
      { merge: true }
    );
  });

  const systemConfigRef = db.doc(`tenants/${TENANT_ID}/system/config`);
  batch.set(
    systemConfigRef,
    {
      tenantId: TENANT_ID,
      programDefaults: {
        defaultProgram: process.env.IMPORT_DEFAULT_PROGRAM || "OSHA",
        defaultStudentStatus: process.env.IMPORT_DEFAULT_STATUS || "Unknown"
      },
      createdAt: now,
      updatedAt: now
    },
    { merge: true }
  );

  await batch.commit();

  console.log("Tenant root dibuat: OK");
  console.log("Meta docs collection dibuat: OK");
  console.log("System config dibuat: OK");
  console.log("=== BOOTSTRAP DONE ===");
}

main().catch((error) => {
  console.error("Bootstrap structure gagal:");
  console.error(error.message);
  process.exit(1);
});