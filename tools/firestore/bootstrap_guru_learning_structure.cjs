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

async function run() {
  const now = new Date().toISOString();

  const writes = [
    db.doc(`tenants/${tenantId}/settings/guru-learning-flow`).set(
      {
        enabled: true,
        version: "1.0",
        updatedAt: now,
        features: {
          sessionContextCard: true,
          studentLearningSnapshot: true,
          studentHistoryTimeline: true,
          quickActionContinue: true,
          quickActionRepeat: true,
          quickActionMurajaah: true,
          singleActiveStudentFlow: true,
        },
      },
      { merge: true }
    ),

    db.doc(`tenants/${tenantId}/studentLearningSnapshots/_bootstrap`).set(
      {
        kind: "bootstrap",
        version: "1.0",
        updatedAt: now,
        description:
          "Collection untuk snapshot cepat lintas guru/lintas kelas per studentId.",
        fields: {
          studentId: "string",
          lastSessionDate: "string",
          lastScheduledDay: "string",
          lastScheduledTime: "string",
          lastTeacherId: "string",
          lastTeacherName: "string",
          lastClassId: "string",
          lastClassName: "string",
          lastTahfizhSurah: "string",
          lastTahfizhAyahFrom: "string",
          lastTahfizhAyahTo: "string",
          lastTahfizhQuality: "string",
          lastMurajaahSummary: "string",
          recommendedNextAction: "continue|repeat|murajaah_first|review_first",
          recommendedLabel: "string",
          snapshotUpdatedAt: "string",
        },
      },
      { merge: true }
    ),

    db.doc(`tenants/${tenantId}/studentLearningHistory/_bootstrap`).set(
      {
        kind: "bootstrap",
        version: "1.0",
        updatedAt: now,
        description:
          "Collection flat histori belajar per siswa per sesi, untuk halaman histori siswa dan lintas guru.",
        fields: {
          historyId: "string",
          studentId: "string",
          sessionDate: "string",
          scheduledDay: "string",
          scheduledTime: "string",
          classId: "string",
          className: "string",
          teacherId: "string",
          teacherName: "string",
          attendanceStatus: "string",
          learningStatus: "string",
          tahfizh: {
            surah: "string",
            ayahFrom: "string",
            ayahTo: "string",
            quality: "string",
            note: "string",
          },
          murajaahEntries: [
            {
              page: "number",
              durationMinutes: "number",
              quality: "string",
              note: "string",
            },
          ],
          note: "string",
          reportSubmittedAt: "string",
          createdAt: "string",
        },
      },
      { merge: true }
    ),

    db.doc(`tenants/${tenantId}/studentLearningHistoryIndex/_bootstrap`).set(
      {
        kind: "bootstrap",
        version: "1.0",
        updatedAt: now,
        description:
          "Placeholder untuk kebutuhan index/query turunan jika nanti mau dipakai cepat di dashboard guru/admin.",
      },
      { merge: true }
    ),
  ];

  await Promise.all(writes);

  console.log("");
  console.log("✅ Bootstrap Firestore selesai");
  console.log(`Tenant: ${tenantId}`);
  console.log("Docs dibuat:");
  console.log(`- tenants/${tenantId}/settings/guru-learning-flow`);
  console.log(`- tenants/${tenantId}/studentLearningSnapshots/_bootstrap`);
  console.log(`- tenants/${tenantId}/studentLearningHistory/_bootstrap`);
  console.log(`- tenants/${tenantId}/studentLearningHistoryIndex/_bootstrap`);
  console.log("");
  console.log("Catatan:");
  console.log("- Doc _bootstrap hanya untuk materialize struktur collection.");
  console.log("- Saat query collection produksi, filter doc id '_bootstrap' agar tidak ikut terbaca.");
  console.log("");
}

run().catch((error) => {
  console.error("❌ Bootstrap Firestore gagal");
  console.error(error);
  process.exit(1);
});
