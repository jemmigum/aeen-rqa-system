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

const TEACHERS = [
  {
    id: "teacher-shani",
    teacherName: "Ustadzah Shani",
    teacherCode: "SHANI",
    availableTimes: ["08.00", "09.00", "10.00", "11.00", "13.00", "14.00", "16.00", "17.00"],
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

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

async function bootstrapCollectionDocs() {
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
        isActive: "boolean",
        availableDays: "string[]",
        availableTimes: "string[]",
        updatedBy: "string",
        updatedAt: "string",
        createdAt: "string",
      },
      updatedAt: now,
    },
    { merge: true }
  );

  await db.doc(`tenants/${tenantId}/teacherTeachingSlots/_bootstrap`).set(
    {
      kind: "bootstrap",
      description: "Slot mengajar guru yang ditentukan admin",
      fields: {
        id: "string",
        teacherId: "string",
        teacherName: "string",
        day: "string",
        time: "string",
        program: "string",
        label: "string",
        zoomOwnerType: "teacher",
        zoomOwnerId: "string",
        zoomLink: "string",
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
      description: "Assignment siswa ke slot guru",
      fields: {
        id: "string",
        studentId: "string",
        studentName: "string",
        program: "string",
        slotIndex: "number",
        slotId: "string",
        teacherId: "string",
        teacherName: "string",
        day: "string",
        time: "string",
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
        isActive: true,
        availableDays: DAYS,
        availableTimes: teacher.availableTimes,
        updatedBy: "bootstrap-script",
        updatedAt: now,
        createdAt: now,
      },
      { merge: true }
    );
  }
}

function buildTeacherSlotId(teacherId, day, time) {
  return `slot-${teacherId.replace("teacher-", "")}-${day.toLowerCase()}-${time.replace(".", "")}`;
}

async function seedTeacherTeachingSlots() {
  const now = nowIso();

  for (const teacher of TEACHERS) {
    for (const day of DAYS) {
      for (const time of teacher.availableTimes) {
        const slotId = buildTeacherSlotId(teacher.id, day, time);

        await db.doc(`tenants/${tenantId}/teacherTeachingSlots/${slotId}`).set(
          {
            id: slotId,
            teacherId: teacher.id,
            teacherName: teacher.teacherName,
            day,
            time,
            program: "",
            label: `${day} ${time} - ${teacher.teacherName}`,
            zoomOwnerType: "teacher",
            zoomOwnerId: teacher.id,
            zoomLink: "",
            isActive: true,
            updatedBy: "bootstrap-script",
            updatedAt: now,
            createdAt: now,
          },
          { merge: true }
        );
      }
    }
  }
}

async function bootstrapAssignmentExample() {
  const now = nowIso();

  await db.doc(`tenants/${tenantId}/studentScheduleAssignments/SSA-EXAMPLE-001`).set(
    {
      id: "SSA-EXAMPLE-001",
      studentId: "OSID-25-2194",
      studentName: "Bu Endang Widia",
      program: "TNO",
      slotIndex: 1,
      slotId: "slot-shani-selasa-1000",
      teacherId: "teacher-shani",
      teacherName: "Ustadzah Shani",
      day: "Selasa",
      time: "10.00",
      isActive: false,
      effectiveStartDate: "2026-04-08",
      effectiveEndDate: "2026-04-08",
      updatedBy: "bootstrap-script",
      updatedAt: now,
      createdAt: now,
    },
    { merge: true }
  );

  await db.doc(`tenants/${tenantId}/studentScheduleAssignments/SSA-EXAMPLE-002`).set(
    {
      id: "SSA-EXAMPLE-002",
      studentId: "OSID-25-2194",
      studentName: "Bu Endang Widia",
      program: "TNO",
      slotIndex: 2,
      slotId: "slot-nurmala-kamis-1900",
      teacherId: "teacher-nurmala",
      teacherName: "Ustadzah Nurmala",
      day: "Kamis",
      time: "19.00",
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
  await bootstrapCollectionDocs();
  await seedTeachers();
  await seedTeacherTeachingSlots();
  await bootstrapAssignmentExample();

  console.log("");
  console.log("✅ Bootstrap teacher / slot / assignment selesai");
  console.log(`Tenant: ${tenantId}`);
  console.log("");
  console.log("Collections:");
  console.log(`- tenants/${tenantId}/teachers`);
  console.log(`- tenants/${tenantId}/teacherTeachingSlots`);
  console.log(`- tenants/${tenantId}/studentScheduleAssignments`);
  console.log("");
  console.log("Guru yang dibuat:");
  TEACHERS.forEach((teacher) => {
    console.log(`- ${teacher.teacherName}`);
  });
  console.log("");
  console.log("Catatan:");
  console.log("- Slot dibuat untuk Senin-Sabtu sesuai jam real guru.");
  console.log("- Zoom link masih kosong dan nanti diisi admin.");
  console.log("- Assignment contoh Bu Endang dibuat sebagai contoh struktur.");
  console.log("");
}

run().catch((error) => {
  console.error("❌ Bootstrap gagal");
  console.error(error);
  process.exit(1);
});