const {
  TENANT_ID,
  resolveServiceAccountPath,
  getDb,
  tenantCollection
} = require("./_shared.cjs");

async function main() {
  console.log("=== FIRESTORE CHECK ===");
  console.log("Tenant ID:", TENANT_ID);
  console.log("Service account path:", resolveServiceAccountPath());

  const db = getDb();

  const [tenantDoc, studentsSnap, classesSnap, invoicesSnap] = await Promise.all([
    db.doc(`tenants/${TENANT_ID}`).get(),
    db.collection(tenantCollection("students")).limit(5).get(),
    db.collection(tenantCollection("classes")).limit(5).get(),
    db.collection(tenantCollection("invoices")).limit(5).get()
  ]);

  console.log("Tenant doc exists:", tenantDoc.exists);
  console.log("Students docs:", studentsSnap.size);
  console.log("Classes docs:", classesSnap.size);
  console.log("Invoices docs:", invoicesSnap.size);
  console.log("Firestore connection: OK");
}

main().catch((error) => {
  console.error("Firestore check gagal:");
  console.error(error.message);
  process.exit(1);
});