const {
  IMPORT_FILE,
  IMPORT_SHEET,
  getNormalizedStudents
} = require("./_shared.cjs");

async function main() {
  console.log("=== PREVIEW STUDENTS IMPORT ===");
  console.log("File:", IMPORT_FILE);
  console.log("Sheet:", IMPORT_SHEET || "(sheet pertama)");

  const students = getNormalizedStudents();

  console.log("Total normalized rows:", students.length);
  console.log("--- Preview 5 rows ---");

  students.slice(0, 5).forEach((item, index) => {
    console.log(`\n#${index + 1}`);
    console.log(JSON.stringify(item, null, 2));
  });

  const stats = students.reduce(
    (acc, item) => {
      acc.programs[item.program] = (acc.programs[item.program] || 0) + 1;
      acc.days[item.preferredDay || "(kosong)"] =
        (acc.days[item.preferredDay || "(kosong)"] || 0) + 1;
      acc.statuses[item.status] = (acc.statuses[item.status] || 0) + 1;
      return acc;
    },
    { programs: {}, days: {}, statuses: {} }
  );

  console.log("\n--- Summary ---");
  console.log("Programs:", stats.programs);
  console.log("Preferred days:", stats.days);
  console.log("Statuses:", stats.statuses);
}

main().catch((error) => {
  console.error("Preview import gagal:");
  console.error(error.message);
  process.exit(1);
});