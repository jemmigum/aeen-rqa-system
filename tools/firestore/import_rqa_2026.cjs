#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const xlsx = require("xlsx");
const { cert, getApps, initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";
const SOURCE_FILE = process.argv.includes("--file")
  ? process.argv[process.argv.indexOf("--file") + 1]
  : "./data_rqa_2026.xlsx";
const PREVIEW_ONLY = process.argv.includes("--preview");

function getServiceAccountPath() {
  return process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";
}

function loadServiceAccount() {
  const filePath = path.resolve(getServiceAccountPath());

  if (!fs.existsSync(filePath)) {
    throw new Error(`serviceAccount tidak ditemukan di: ${filePath}`);
  }

  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (typeof raw.private_key === "string") {
    raw.private_key = raw.private_key.replace(/\\n/g, "\n");
  }

  return raw;
}

function getDb() {
  if (!getApps().length) {
    initializeApp({
      credential: cert(loadServiceAccount()),
    });
  }
  return getFirestore();
}

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeText(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizePhone(value) {
  const raw = normalizeText(value);
  if (!raw) return "";

  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";

  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  } else if (!digits.startsWith("62")) {
    digits = "62" + digits;
  }

  return "+" + digits;
}

function parseDateValue(value) {
  if (value === null || value === undefined || value === "") return "";

  const text = String(value).trim();
  if (!text) return "";

  const direct = new Date(text);
  if (!Number.isNaN(direct.getTime())) {
    return direct.toISOString().slice(0, 10);
  }

  const match = text.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/);
  if (match) {
    const [, ddRaw, monRaw, yyRaw] = match;
    const months = {
      jan: "01",
      feb: "02",
      mar: "03",
      apr: "04",
      may: "05",
      jun: "06",
      jul: "07",
      aug: "08",
      sep: "09",
      oct: "10",
      nov: "11",
      dec: "12",
    };
    const dd = String(ddRaw).padStart(2, "0");
    const mm = months[monRaw.toLowerCase()];
    const yyyy = yyRaw.length === 2 ? `20${yyRaw}` : yyRaw;
    if (mm) return `${yyyy}-${mm}-${dd}`;
  }

  return text;
}

function sanitizeRowObject(row) {
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    if (key === "__rowNum__") continue;
    out[normalizeKey(key)] = value;
  }
  return out;
}

function firstFilled(row, aliases) {
  for (const alias of aliases) {
    const value = row[normalizeKey(alias)];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }
  return "";
}

function mapDurationToBillingPeriod(durationText) {
  const raw = normalizeText(durationText).toLowerCase();

  if (!raw) return "unknown";
  if (raw.includes("tahun")) return "yearly";
  if (raw.includes("semester")) return "semester";
  if (raw.includes("3 bulan") || raw.includes("quarter")) return "quarterly";
  if (raw.includes("bulan")) return "monthly";
  if (raw.includes("private")) return "private";

  return raw;
}

function buildStudentPayload(rawRow, index) {
  const studentId = normalizeText(
    firstFilled(rawRow, ["Student Id", "studentId", "id"]),
  ).toUpperCase();

  const fullName = normalizeText(
    firstFilled(rawRow, ["Nama Peserta", "Nama", "fullName", "name"]),
  );

  if (!studentId) {
    throw new Error(`Baris ${index + 2}: Student Id kosong`);
  }

  if (!fullName) {
    throw new Error(`Baris ${index + 2}: Nama Peserta kosong`);
  }

  const phone = normalizePhone(
    firstFilled(rawRow, ["NoWhatsApp", "No WhatsApp", "phone", "wa"]),
  );

  const program =
    normalizeText(firstFilled(rawRow, ["Program", "program"])).toUpperCase() ||
    "RQA";

  const durationType = normalizeText(
    firstFilled(rawRow, ["Durasi", "durationType", "duration"]),
  );

  const registrationDate = parseDateValue(
    firstFilled(rawRow, ["Tgl. Pendaftaran", "Tgl Pendaftaran", "registrationDate"]),
  );

  const description = normalizeText(
    firstFilled(rawRow, ["Keterangan", "description", "keterangan"]),
  );

  const nowIso = new Date().toISOString();

  return {
    id: studentId,
    studentId,
    legacyId: studentId,
    fullName,
    email: "",
    phone,
    city: "",
    className: "",
    program,
    gender: "",
    durationType,
    billingPeriod: mapDurationToBillingPeriod(durationType),
    preferredDay: "",
    preferredTime: "",
    registrationDate,
    paymentDate: "",
    startDate: "",
    initialPaymentStatus: "",
    parentName: "",
    status: "Unknown",
    riskNote: "Belum ada data operasional lanjutan",
    attendanceSummary: {
      attended: 0,
      noShow: 0,
      remaining: 0,
      totalPackage: 0,
    },
    billing: {
      currentStatus: "Unknown",
      monthlyFee: "",
      nextDueDate: "",
    },
    tahfizh: {
      latest: "",
      nextTarget: "",
      note: description || "",
      quality: "",
      teacher: "",
      updatedAt: nowIso,
    },
    murajaah: {
      pages: "",
      quality: "",
      note: "",
    },
    source: {
      importBatch: "rqa-2026-import",
      rowNumber: index + 2,
      sourceName: path.basename(SOURCE_FILE),
      note: description || "",
    },
    updatedAt: nowIso,
  };
}

function readWorkbookRows() {
  const resolvedPath = path.resolve(SOURCE_FILE);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`File Excel tidak ditemukan: ${resolvedPath}`);
  }

  const workbook = xlsx.readFile(resolvedPath, { cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    throw new Error("Sheet pertama tidak ditemukan.");
  }

  const rows = xlsx.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false,
  });

  return {
    sheetName,
    rows: rows.map(sanitizeRowObject),
  };
}

async function run() {
  const db = getDb();
  const { sheetName, rows } = readWorkbookRows();

  console.log(`Sheet       : ${sheetName}`);
  console.log(`Total rows   : ${rows.length}`);

  const payloads = rows.map((row, index) => buildStudentPayload(row, index));

  if (PREVIEW_ONLY) {
    console.log(JSON.stringify(payloads.slice(0, 5), null, 2));
    console.log("Preview selesai. Belum menulis ke Firestore.");
    return;
  }

  let created = 0;
  let updated = 0;
  let processed = 0;
  const errors = [];

  for (const payload of payloads) {
    try {
      const docRef = db.doc(`tenants/${TENANT_ID}/students/${payload.studentId}`);
      const snap = await docRef.get();

      const nowIso = new Date().toISOString();

      if (!snap.exists) {
        await docRef.set({
          ...payload,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        created += 1;
      } else {
        const existing = snap.data() || {};
        await docRef.set(
          {
            ...existing,
            ...payload,
            fullName: payload.fullName || existing.fullName || "",
            phone: payload.phone || existing.phone || "",
            email: existing.email || "",
            city: existing.city || "",
            className: existing.className || "",
            program: payload.program || existing.program || "RQA",
            durationType: payload.durationType || existing.durationType || "",
            billingPeriod: payload.billingPeriod || existing.billingPeriod || "unknown",
            registrationDate:
              payload.registrationDate || existing.registrationDate || "",
            tahfizh: {
              ...(existing.tahfizh || {}),
              note:
                payload.tahfizh.note ||
                (existing.tahfizh ? existing.tahfizh.note : "") ||
                "",
              updatedAt:
                existing.tahfizh && existing.tahfizh.updatedAt
                  ? existing.tahfizh.updatedAt
                  : nowIso,
            },
            billing: {
              ...(existing.billing || {}),
              currentStatus:
                payload.billing.currentStatus ||
                (existing.billing ? existing.billing.currentStatus : "") ||
                "Unknown",
            },
            source: {
              ...(existing.source || {}),
              ...(payload.source || {}),
            },
            updatedAt: nowIso,
          },
          { merge: true },
        );
        updated += 1;
      }

      processed += 1;

      if (processed % 100 === 0) {
        console.log(
          `Processed ${processed}/${payloads.length} | created=${created} | updated=${updated} | errors=${errors.length}`,
        );
      }
    } catch (error) {
      errors.push({
        studentId: payload.studentId,
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  console.log("");
  console.log("=== IMPORT SELESAI ===");
  console.log(`Processed : ${processed}`);
  console.log(`Created   : ${created}`);
  console.log(`Updated   : ${updated}`);
  console.log(`Errors    : ${errors.length}`);

  if (errors.length) {
    console.log("");
    console.log("Sample errors:");
    console.log(JSON.stringify(errors.slice(0, 20), null, 2));
  }
}

run().catch((error) => {
  console.error("IMPORT GAGAL");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});