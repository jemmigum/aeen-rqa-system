const {
  TENANT_ID,
  IMPORT_BATCH_LABEL,
  getDb,
  getNormalizedStudents,
  batchSet
} = require("./_shared.cjs");

async function main() {
  console.log("=== IMPORT STUDENTS TO FIRESTORE ===");
  console.log("Tenant:", TENANT_ID);
  console.log("Import batch:", IMPORT_BATCH_LABEL);

  const db = getDb();
  const students = getNormalizedStudents();

  if (!students.length) {
    throw new Error("Tidak ada row valid untuk diimport.");
  }

  const existingMetaRef = db.doc(`tenants/${TENANT_ID}/students/_meta`);
  await existingMetaRef.set(
    {
      isMeta: true,
      lastImportBatch: IMPORT_BATCH_LABEL,
      lastImportCount: students.length,
      lastImportedAt: new Date().toISOString()
    },
    { merge: true }
  );

  await batchSet("students", students, (item) => item.id);

  console.log(`Imported students: ${students.length}`);
  console.log("=== IMPORT DONE ===");
}

main().catch((error) => {
  console.error("Import students gagal:");
  console.error(error.message);
  process.exit(1);
});