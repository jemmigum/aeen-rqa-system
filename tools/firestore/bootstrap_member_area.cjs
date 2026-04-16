const fs = require("node:fs");
const path = require("node:path");
const { cert, initializeApp, getApps } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";
const SERVICE_ACCOUNT_PATH =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";

function loadServiceAccount() {
  const filePath = path.resolve(process.cwd(), SERVICE_ACCOUNT_PATH);
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);

  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: String(parsed.private_key || "").replace(/\\n/g, "\n"),
  };
}

function getDb() {
  if (getApps().length === 0) {
    initializeApp({
      credential: cert(loadServiceAccount()),
    });
  }

  return getFirestore();
}

function nowIso() {
  return new Date().toISOString();
}

async function setDoc(db, docPath, data) {
  await db.doc(docPath).set(
    {
      ...data,
      updatedAt: data.updatedAt || nowIso(),
    },
    { merge: true }
  );
  console.log("OK:", docPath);
}

async function main() {
  const db = getDb();
  const base = `tenants/${TENANT_ID}`;

  await setDoc(db, `${base}/settings/member-area`, {
    id: "member-area",
    memberSystemEnabled: true,
    basicMemberAreaEnabled: true,
    activeMemberAreaEnabled: true,
    affiliateEnabled: true,
    defaultFreeEbookEnabled: true,
    requireActivationReview: true,
    activePrograms: ["RQA", "LITE", "TNO", "OSHA"],
    activeBillingPeriods: ["monthly", "quarterly", "semester", "yearly"],
    notes: "Bootstrap member area AEEN",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/digitalProducts/_meta`, {
    id: "_meta",
    isMeta: true,
    title: "Digital products meta",
    totalSeeded: 4,
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/digitalProducts/ebook-free-001`, {
    id: "ebook-free-001",
    code: "EBOOK_FREE_1",
    title: "Free Ebook Member",
    type: "ebook",
    status: "active",
    accessLevel: "basic",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/digitalProducts/ecourse-rqa-monthly`, {
    id: "ecourse-rqa-monthly",
    code: "ECOURSE_RQA_MONTHLY",
    title: "Bonus eCourse RQA Bulanan",
    type: "ecourse",
    status: "active",
    accessLevel: "active",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/digitalProducts/ecourse-rqa-yearly`, {
    id: "ecourse-rqa-yearly",
    code: "ECOURSE_RQA_YEARLY",
    title: "Bonus eCourse RQA Tahunan",
    type: "ecourse",
    status: "active",
    accessLevel: "active",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/digitalProducts/webinar-recording-bonus`, {
    id: "webinar-recording-bonus",
    code: "WEBINAR_RECORDING_BONUS",
    title: "Bonus Rekaman Webinar",
    type: "recording",
    status: "active",
    accessLevel: "active",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/memberSegments/_meta`, {
    id: "_meta",
    isMeta: true,
    availableSegments: [
      "active_member",
      "inactive_member",
      "alumni_member",
      "affiliate_candidate",
      "reactivation_candidate"
    ],
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/memberSegments/active_member`, {
    id: "active_member",
    label: "Active Member",
    description: "Peserta aktif operasional",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/memberSegments/inactive_member`, {
    id: "inactive_member",
    label: "Inactive Member",
    description: "Pernah ikut program tetapi tidak aktif",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/memberSegments/affiliate_candidate`, {
    id: "affiliate_candidate",
    label: "Affiliate Candidate",
    description: "Layak ditawari referral/affiliate",
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/memberEntitlements/_meta`, {
    id: "_meta",
    isMeta: true,
    fields: [
      "ebookFree",
      "ecourseAccess",
      "hafalanHistoryAccess",
      "heatmapAccess",
      "affiliateAccess",
      "webinarRecordingAccess"
    ],
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/memberAccess/_meta`, {
    id: "_meta",
    isMeta: true,
    fields: [
      "memberStatus",
      "accessTier",
      "activeProgram",
      "billingPeriod",
      "activationSource",
      "accessStartAt",
      "accessEndAt",
      "lastActivationAt",
      "affiliateStatus"
    ],
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/programEnrollments/_meta`, {
    id: "_meta",
    isMeta: true,
    availablePrograms: ["RQA", "LITE", "TNO", "OSHA"],
    availablePeriods: ["monthly", "quarterly", "semester", "yearly"],
    statuses: ["active", "inactive", "paused", "completed"],
    createdAt: nowIso(),
  });

  await setDoc(db, `${base}/users/_memberAreaMeta`, {
    id: "_memberAreaMeta",
    isMeta: true,
    note: "users collection already exists; member login mapping can attach here",
    createdAt: nowIso(),
  });

  const studentsSnap = await db.collection(`${base}/students`).limit(50).get();

  for (const doc of studentsSnap.docs) {
    const raw = doc.data() || {};
    const studentId = doc.id;
    const program = typeof raw.program === "string" && raw.program.trim()
      ? raw.program.trim().toUpperCase()
      : "UNKNOWN";

    const durationType = typeof raw.durationType === "string"
      ? raw.durationType.trim().toLowerCase()
      : "monthly";

    const initialPaymentStatus =
      typeof raw.initialPaymentStatus === "string"
        ? raw.initialPaymentStatus.trim().toLowerCase()
        : "";

    const memberStatus =
      initialPaymentStatus === "done" ? "active_candidate" : "inactive";

    await setDoc(db, `${base}/memberAccess/${studentId}`, {
      id: studentId,
      studentId,
      memberStatus,
      accessTier: memberStatus === "active_candidate" ? "candidate" : "basic",
      activeProgram: program,
      billingPeriod: durationType,
      activationSource: "bootstrap_member_area",
      affiliateStatus: "eligible",
      accessStartAt: raw.source?.startDate || null,
      accessEndAt: null,
      lastActivationAt: null,
      createdAt: nowIso(),
    });

    await setDoc(db, `${base}/memberEntitlements/${studentId}`, {
      id: studentId,
      studentId,
      ebookFree: true,
      ecourseAccess: false,
      hafalanHistoryAccess: false,
      heatmapAccess: false,
      affiliateAccess: true,
      webinarRecordingAccess: false,
      createdAt: nowIso(),
    });
  }

  console.log("SELESAI bootstrap member area:", TENANT_ID);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
