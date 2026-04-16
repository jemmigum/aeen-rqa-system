/**
 * Bootstrap Teachers AEEN
 * Jalankan:
 * node tools/firestore/bootstrap_teachers.cjs
 */

const admin = require("firebase-admin");
const path = require("path");

// === CONFIG ===
const TENANT_ID = "aeen-main";
const SERVICE_ACCOUNT_PATH = path.join(
  __dirname,
  "../../serviceAccount.json"
);

// === INIT FIREBASE ADMIN ===
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(require(SERVICE_ACCOUNT_PATH)),
  });
}

const db = admin.firestore();

// === DATA GURU ===
const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const teachers = [
  {
    id: "teacher-shani",
    teacherName: "Ustadzah Shani",
    availableDays: DAYS,
    availableTimes: [
      "08.00",
      "09.00",
      "10.00",
      "11.00",
      "13.00",
      "14.00",
      "16.00",
      "17.00",
      "19.00",
    ],
  },
  {
    id: "teacher-eulis",
    teacherName: "Ustadzah Eulis",
    availableDays: DAYS,
    availableTimes: [
      "08.00",
      "09.00",
      "10.00",
      "11.00",
      "13.00",
      "14.00",
      "16.00",
      "17.00",
      "19.00", // ✅ tambahan
    ],
  },
  {
    id: "teacher-asep",
    teacherName: "Ustadz Asep",
    availableDays: DAYS,
    availableTimes: [
      "08.00",
      "09.00",
      "10.00",
      "11.00",
      "13.00",
      "14.00",
      "16.00",
      "17.00",
      "19.00", // ✅ tambahan
    ],
  },
  {
    id: "teacher-nurmala",
    teacherName: "Ustadzah Nurmala",
    availableDays: DAYS,
    availableTimes: [
      "05.00",
      "16.00",
      "17.00",
      "19.00",
      "20.00",
    ],
  },
  {
    id: "teacher-sakinah",
    teacherName: "Ustadzah Sakinah",
    availableDays: DAYS,
    availableTimes: [
      "05.00",
      "16.00",
      "17.00",
      "19.00",
      "20.00",
    ],
  },
  {
    id: "teacher-yudha",
    teacherName: "Ustadz Yudha",
    availableDays: DAYS,
    availableTimes: [
      "05.00",
      "16.00",
      "17.00",
      "19.00",
      "20.00",
    ],
  },
];

// === EXECUTE ===
async function run() {
  console.log("🚀 Bootstrap teachers...");

  for (const teacher of teachers) {
    const ref = db.doc(
      `tenants/${TENANT_ID}/teachers/${teacher.id}`
    );

    await ref.set(
      {
        ...teacher,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    console.log(`✅ ${teacher.teacherName} inserted`);
  }

  console.log("🎉 DONE!");
  process.exit(0);
}

run().catch((err) => {
  console.error("❌ ERROR:", err);
  process.exit(1);
});