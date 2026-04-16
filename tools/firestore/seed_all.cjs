const {
  TENANT_ID,
  students,
  classes,
  invoices,
  getClassHealthSnapshots,
  getReminderQueue,
  batchSet
} = require("./_shared.cjs");

async function main() {
  console.log("=== FIRESTORE SEED START ===");
  console.log("Tenant:", TENANT_ID);

  const now = new Date().toISOString();

  await batchSet(
    "students",
    students.map((item) => ({
      ...item,
      createdAt: now,
      updatedAt: now
    })),
    (item) => item.id
  );
  console.log(`Seed students: ${students.length}`);

  await batchSet(
    "classes",
    classes.map((item) => ({
      ...item,
      createdAt: now,
      updatedAt: now
    })),
    (item) => item.id
  );
  console.log(`Seed classes: ${classes.length}`);

  await batchSet(
    "invoices",
    invoices.map((item) => ({
      ...item,
      createdAt: now,
      updatedAt: now
    })),
    (item) => item.id
  );
  console.log(`Seed invoices: ${invoices.length}`);

  const classHealth = getClassHealthSnapshots();
  await batchSet("classHealthSnapshots", classHealth, (item) => item.id);
  console.log(`Seed classHealthSnapshots: ${classHealth.length}`);

  const reminders = getReminderQueue();
  await batchSet("reminderQueue", reminders, (item) => item.id);
  console.log(`Seed reminderQueue: ${reminders.length}`);

  console.log("=== FIRESTORE SEED DONE ===");
}

main().catch((error) => {
  console.error("Seed gagal:");
  console.error(error.message);
  process.exit(1);
});