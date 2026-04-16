const admin = require("firebase-admin");
const path = require("path");

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";

const serviceAccountPath = path.join(process.cwd(), "serviceAccount.json");
const serviceAccount = require(serviceAccountPath);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

async function main() {
  const username = "superadmin";
  const docId = "super-admin-aeen";
  const now = new Date().toISOString();

  const payload = {
    id: docId,
    username,
    password: "860970",
    fullName: "Super Admin AEEN",
    role: "super_admin",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const ref = db.doc(`tenants/${TENANT_ID}/users/${docId}`);
  await ref.set(payload, { merge: true });

  console.log("✅ Super Admin berhasil dibuat / diperbarui");
  console.log(`Tenant   : ${TENANT_ID}`);
  console.log(`Doc path : tenants/${TENANT_ID}/users/${docId}`);
  console.log(`Username : ${payload.username}`);
  console.log(`Password : ${payload.password}`);
  console.log(`Role     : ${payload.role}`);
}

main().catch((error) => {
  console.error("❌ Gagal membuat Super Admin");
  console.error(error);
  process.exit(1);
});