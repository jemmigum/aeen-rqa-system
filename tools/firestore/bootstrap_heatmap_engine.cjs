const { TENANT_ID, getDb, tenantDoc } = require("./_shared.cjs");

async function main() {
  console.log("=== BOOTSTRAP HEATMAP ENGINE ===");
  console.log("Tenant:", TENANT_ID);

  const db = getDb();
  const now = new Date().toISOString();

  const metaDocs = [
    { collection: "murajaahLogs", id: "_meta", label: "Murajaah logs meta" },
    { collection: "murajaahHeatmap", id: "_meta", label: "Murajaah heatmap meta" },
    { collection: "notifications", id: "_meta", label: "Notifications meta" }
  ];

  const batch = db.batch();

  metaDocs.forEach((item) => {
    const ref = db.doc(tenantDoc(item.collection, item.id));
    batch.set(
      ref,
      {
        isMeta: true,
        label: item.label,
        tenantId: TENANT_ID,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
  });

  await batch.commit();

  console.log("Heatmap engine collections bootstrapped: OK");
}

main().catch((error) => {
  console.error("Bootstrap heatmap engine gagal:");
  console.error(error.message);
  process.exit(1);
});