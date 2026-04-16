const admin = require("firebase-admin");
const serviceAccount = require("../../serviceAccount.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const TENANT_ID = "aeen-main";

async function run() {
  console.log("🚀 Init payment structure...");

  // PROGRAMS
  const programs = [
    {
      id: "OSHA",
      data: {
        name: "OSHA",
        sessionsPerWeek: 1,
        price: {
          monthly: 89000,
          quarter: 240000,
          semester: 440000,
          yearly: 780000,
        },
      },
    },
    {
      id: "RQA",
      data: {
        name: "RQA",
        sessionsPerWeek: 6,
        price: {
          monthly: 300000,
          quarter: 750000,
          semester: 1500000,
          yearly: 2400000,
        },
      },
    },
    {
      id: "LITE",
      data: {
        name: "Lite",
        sessionsPerWeek: 3,
        price: {
          monthly: 150000,
          quarter: 400000,
          semester: 750000,
          yearly: 1500000,
        },
      },
    },
    {
      id: "TNO",
      data: {
        name: "TNO",
        sessionsPerWeek: 2,
        price: {
          monthly: 135000,
          semester: 730000,
          yearly: 1366000,
        },
      },
    },
  ];

  for (const p of programs) {
    await db
      .collection("tenants")
      .doc(TENANT_ID)
      .collection("programs")
      .doc(p.id)
      .set(p.data);

    console.log(`✅ Program ${p.id} created`);
  }

  // BILLING RULES
  await db
    .collection("tenants")
    .doc(TENANT_ID)
    .collection("billingRules")
    .doc("config")
    .set({
      gracePeriodDays: 3,
      autoDeactivate: true,
      reminderBeforeDays: [7, 3, 1],
    });

  console.log("✅ Billing rules created");

  console.log("🔥 DONE");
}

run().catch(console.error);