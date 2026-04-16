const fs = require("fs");
const path = require("path");
const admin = require("firebase-admin");

const tenantId =
  process.argv[2] ||
  process.env.NEXT_PUBLIC_TENANT_ID ||
  "aeen-main";

const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
  path.join(process.cwd(), "serviceAccount.json");

if (!fs.existsSync(serviceAccountPath)) {
  console.error("serviceAccount.json tidak ditemukan di:", serviceAccountPath);
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

function nowIso() {
  return new Date().toISOString();
}

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const TEACHERS = [
  {
    id: "teacher-shani",
    teacherName: "Ustadzah Shani",
    teacherCode: "SHANI",
    availableTimes: ["05.00", "08.00", "09.00", "10.00", "11.00", "13.00", "14.00", "16.00", "17.00"],
  },
  {
    id: "teacher-eulis",
    teacherName: "Ustadzah Eulis",
    teacherCode: "EULIS",
    availableTimes: ["08.00", "09.00", "10.00", "11.00", "13.00", "14.00", "16.00", "17.00"],
  },
  {
    id: "teacher-asep",
    teacherName: "Ustadz Asep",
    teacherCode: "ASEP",
    availableTimes: ["08.00", "09.00", "10.00", "11.00", "13.00", "14.00", "16.00", "17.00"],
  },
  {
    id: "teacher-nurmala",
    teacherName: "Ustadzah Nurmala",
    teacherCode: "NURMALA",
    availableTimes: ["05.00", "16.00", "17.00", "19.00", "20.00"],
  },
  {
    id: "teacher-sakinah",
    teacherName: "Ustadzah Sakinah",
    teacherCode: "SAKINAH",
    availableTimes: ["05.00", "16.00", "17.00", "19.00", "20.00"],
  },
  {
    id: "teacher-yudha",
    teacherName: "Ustadz Yudha",
    teacherCode: "YUDHA",
    availableTimes: ["05.00", "16.00", "17.00", "19.00", "20.00"],
  },
];

async function bootstrapMetaDocs() {
  const now = nowIso();

  await db.doc(`tenants/${tenantId}/teachers/_bootstrap`).set(
    {
      kind: "bootstrap",
      description: "Master data guru AEEN",
      fields: {
        id: "string",
        teacherName: "string",
        teacherCode: "string",
        zoomLink: "string",
        zoomMeetingId: "string",
        zoomPasscode: "string",
        availableDays: "string[]",
        availableTimes: "string[]",
        isActive: "boolean",
        updatedBy: "string",
        updatedAt: "string",
        createdAt: "string",
      },
      updatedAt: now,
    },
    { merge: true }
  );

  await db.doc(`tenants/${tenantId}/studentScheduleAssignments/_bootstrap`).set(
    {
      kind: "bootstrap",
      description: "Assignment jadwal aktif siswa",
      fields: {
        id: "string",
        studentId: "string",
        studentName: "string",
        program: "RQA|Lite|TNO|OSHA",
        slotIndex: "number",
        day: "string",
        time: "string",
        teacherId: "string",
        teacherName: "string",
        zoomOwnerType: "teacher",
        zoomOwnerId: "string",
        zoomLink: "string",
        isActive: "boolean",
        effectiveStartDate: "string",
        effectiveEndDate: "string",
        updatedBy: "string",
        updatedAt: "string",
        createdAt: "string",
      },
      updatedAt: now,
    },
    { merge: true }
  );
}

async function seedTeachers() {
  const now = nowIso();

  for (const teacher of TEACHERS) {
    await db.doc(`tenants/${tenantId}/teachers/${teacher.id}`).set(
      {
        id: teacher.id,
        teacherName: teacher.teacherName,
        teacherCode: teacher.teacherCode,
        zoomLink: "",
        zoomMeetingId: "",
        zoomPasscode: "",
        availableDays: DAYS,
        availableTimes: teacher.availableTimes,
        isActive: true,
        updatedBy: "bootstrap-script",
        updatedAt: now,
        createdAt: now,
      },
      { merge: true }
    );
  }
}

async function seedExampleAssignments() {
  const now = nowIso();

  await db.doc(`tenants/${tenantId}/studentScheduleAssignments/SSA-OSID-25-2194-001`).set(
    {
      id: "SSA-OSID-25-2194-001",
      studentId: "OSID-25-2194",
      studentName: "Bu Endang Widia",
      program: "TNO",
      slotIndex: 1,
      day: "Selasa",
      time: "10.00",
      teacherId: "teacher-shani",
      teacherName: "Ustadzah Shani",
      zoomOwnerType: "teacher",
      zoomOwnerId: "teacher-shani",
      zoomLink: "",
      isActive: true,
      effectiveStartDate: "2026-04-08",
      effectiveEndDate: "",
      updatedBy: "bootstrap-script",
      updatedAt: now,
      createdAt: now,
    },
    { merge: true }
  );

  await db.doc(`tenants/${tenantId}/studentScheduleAssignments/SSA-OSID-25-2194-002`).set(
    {
      id: "SSA-OSID-25-2194-002",
      studentId: "OSID-25-2194",
      studentName: "Bu Endang Widia",
      program: "TNO",
      slotIndex: 2,
      day: "Kamis",
      time: "19.00",
      teacherId: "teacher-nurmala",
      teacherName: "Ustadzah Nurmala",
      zoomOwnerType: "teacher",
      zoomOwnerId: "teacher-nurmala",
      zoomLink: "",
      isActive: true,
      effectiveStartDate: "2026-04-08",
      effectiveEndDate: "",
      updatedBy: "bootstrap-script",
      updatedAt: now,
      createdAt: now,
    },
    { merge: true }
  );
}

async function run() {
  await bootstrapMetaDocs();
  await seedTeachers();
  await seedExampleAssignments();

  console.log("");
  console.log("✅ Bootstrap final teachers + studentScheduleAssignments selesai");
  console.log(`Tenant: ${tenantId}`);
  console.log("");
  console.log("Collections:");
  console.log(`- tenants/${tenantId}/teachers`);
  console.log(`- tenants/${tenantId}/studentScheduleAssignments`);
  console.log("");
  console.log("Guru dibuat:");
  TEACHERS.forEach((teacher) => {
    console.log(`- ${teacher.teacherName}`);
  });
  console.log("");
  console.log("Contoh assignment dibuat:");
  console.log("- Bu Endang Widia / OSID-25-2194");
  console.log("  1. Selasa 10.00 - Ustadzah Shani");
  console.log("  2. Kamis 19.00 - Ustadzah Nurmala");
  console.log("");
  console.log("Catatan:");
  console.log("- Struktur teacherTeachingSlots sudah dibuang agar tidak dobel.");
  console.log("- Hari, jam, dan guru langsung disimpan di studentScheduleAssignments.");
  console.log("- Zoom default masih kosong dan nanti diisi admin.");
  console.log("- Ustadzah Shani sekarang juga tersedia di jam 05.00.");
  console.log("");
}

run().catch((error) => {
  console.error("❌ Bootstrap gagal");
  console.error(error);
  process.exit(1);
});