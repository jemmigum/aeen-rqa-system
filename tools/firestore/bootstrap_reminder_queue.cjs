const fs = require("node:fs");
const path = require("node:path");
const admin = require("firebase-admin");

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

function loadServiceAccount() {
  const filePath = path.resolve(process.cwd(), "serviceAccount.json");

  if (!fs.existsSync(filePath)) {
    throw new Error("serviceAccount.json tidak ditemukan di root project");
  }

  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function main() {
  const serviceAccount = loadServiceAccount();

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: serviceAccount.project_id,
        clientEmail: serviceAccount.client_email,
        privateKey: serviceAccount.private_key,
      }),
    });
  }

  const db = admin.firestore();

  const reminderMetaRef = db.doc(`tenants/${TENANT_ID}/reminderQueue/_meta`);
  const alertsMetaRef = db.doc(`tenants/${TENANT_ID}/alerts/_meta`);

  const now = new Date().toISOString();

  await reminderMetaRef.set(
    {
      id: "_meta",
      isMeta: true,
      tenantId: TENANT_ID,
      totalItems: 0,
      queuedCount: 0,
      sentCount: 0,
      failedCount: 0,
      cancelledCount: 0,
      lastRebuildAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  await alertsMetaRef.set(
    {
      id: "_meta",
      isMeta: true,
      tenantId: TENANT_ID,
      updatedAt: now,
    },
    { merge: true }
  );

  console.log("✅ reminderQueue/_meta siap");
  console.log("✅ alerts/_meta siap");
  console.log(`✅ Tenant: ${TENANT_ID}`);
}

main().catch((error) => {
  console.error("❌ Gagal bootstrap reminder queue");
  console.error(error);
  process.exit(1);
});