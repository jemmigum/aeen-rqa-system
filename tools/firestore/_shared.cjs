const fs = require("node:fs");
const path = require("node:path");
const XLSX = require("xlsx");
const admin = require("firebase-admin");

const TENANT_ID = process.env.NEXT_PUBLIC_TENANT_ID || "aeen-main";
const SERVICE_ACCOUNT_PATH =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";
const IMPORT_FILE =
  process.env.IMPORT_STUDENTS_FILE || "./imports/students/osha-4500.xlsx";
const IMPORT_SHEET = process.env.IMPORT_STUDENTS_SHEET || "";
const IMPORT_DEFAULT_PROGRAM =
  process.env.IMPORT_DEFAULT_PROGRAM || "OSHA";
const IMPORT_DEFAULT_STATUS =
  process.env.IMPORT_DEFAULT_STATUS || "Unknown";
const IMPORT_BATCH_LABEL =
  process.env.IMPORT_BATCH_LABEL || "legacy-osha-import";

function resolveServiceAccountPath() {
  return path.resolve(process.cwd(), SERVICE_ACCOUNT_PATH);
}

function loadServiceAccount() {
  const filePath = resolveServiceAccountPath();

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `serviceAccount.json tidak ditemukan di: ${filePath}`
    );
  }

  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function getAdminApp() {
  if (admin.apps.length > 0) {
    return admin.apps[0];
  }

  const serviceAccount = loadServiceAccount();

  return admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

function getDb() {
  const app = getAdminApp();
  return admin.firestore(app);
}

function tenantCollection(name) {
  return `tenants/${TENANT_ID}/${name}`;
}

function tenantDoc(collectionName, docId) {
  return `${tenantCollection(collectionName)}/${docId}`;
}

function toIsoDate(value) {
  if (!value && value !== 0) return "";

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      const year = String(parsed.y).padStart(4, "0");
      const month = String(parsed.m).padStart(2, "0");
      const day = String(parsed.d).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
  }

  const raw = String(value).trim();
  if (!raw) return "";

  const ddmmyyyyMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (ddmmyyyyMatch) {
    const [, d, m, y] = ddmmyyyyMatch;
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  const monthMap = {
    jan: "01",
    feb: "02",
    mar: "03",
    apr: "04",
    mei: "05",
    jun: "06",
    jul: "07",
    agu: "08",
    ags: "08",
    sep: "09",
    okt: "10",
    nov: "11",
    des: "12",
  };

  const indoShortMatch = raw
    .toLowerCase()
    .replace(/\./g, "")
    .match(/^(\d{1,2})\s([a-z]{3})\s(\d{2,4})$/);

  if (indoShortMatch) {
    const [, d, mon, yRaw] = indoShortMatch;
    const month = monthMap[mon];
    const year =
      yRaw.length === 2 ? `20${yRaw}` : yRaw;
    if (month) {
      return `${year}-${month}-${String(d).padStart(2, "0")}`;
    }
  }

  const direct = new Date(raw);
  if (!Number.isNaN(direct.getTime())) {
    return direct.toISOString().slice(0, 10);
  }

  return "";
}

function normalizePhone(value) {
  const raw = String(value || "").replace(/[^\d]/g, "");
  if (!raw) return "";

  if (raw.startsWith("62")) return `+${raw}`;
  if (raw.startsWith("0")) return `+62${raw.slice(1)}`;
  return `+62${raw}`;
}

function normalizeEmail(value) {
  const raw = String(value || "").trim().toLowerCase();
  return raw;
}

function cleanText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function inferProgramFromId(id) {
  const upper = String(id || "").toUpperCase();

  if (upper.startsWith("OSID")) return "OSHA";
  if (upper.startsWith("RQA")) return "RQA";
  if (upper.startsWith("TNO")) return "TNO";

  return IMPORT_DEFAULT_PROGRAM;
}

function buildClassName(program, day, time) {
  const p = cleanText(program || IMPORT_DEFAULT_PROGRAM);
  const d = cleanText(day);
  const t = cleanText(time);

  if (!d && !t) return p;
  if (d && !t) return `${p} ${d}`;
  if (!d && t) return `${p} ${t}`;
  return `${p} ${d} ${t}`;
}

function mapPaymentToInitialStatus(value) {
  const raw = cleanText(value).toLowerCase();

  if (!raw) return "Unknown";
  if (raw === "done") return "Done";
  if (raw === "paid") return "Done";
  if (raw === "lunas") return "Done";
  if (raw === "pending") return "Pending";
  if (raw === "unpaid") return "Unpaid";

  return cleanText(value);
}

function mapGender(value) {
  const raw = cleanText(value).toLowerCase();

  if (raw === "ikhwan") return "Ikhwan";
  if (raw === "akhwat") return "Akhwat";

  return cleanText(value);
}

function readRowsFromSheet() {
  const filePath = path.resolve(process.cwd(), IMPORT_FILE);

  if (!fs.existsSync(filePath)) {
    throw new Error(`File import tidak ditemukan: ${filePath}`);
  }

  const workbook = XLSX.readFile(filePath, { cellDates: true });
  const sheetName = IMPORT_SHEET || workbook.SheetNames[0];

  if (!sheetName || !workbook.Sheets[sheetName]) {
    throw new Error(
      `Sheet tidak ditemukan. Sheet tersedia: ${workbook.SheetNames.join(", ")}`
    );
  }

  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet, {
    defval: "",
    raw: false,
  });
}

function normalizeStudentRow(row, index) {
  const rawId = cleanText(row["ID"]);
  const id = rawId || `LEGACY-${String(index + 1).padStart(5, "0")}`;
  const program = inferProgramFromId(id);
  const preferredDay = cleanText(row["Pilihan Hari"]);
  const preferredTime = cleanText(row["Pilihan Jam"]);
  const registrationDate = toIsoDate(row["Tanggal"]);
  const startDate = toIsoDate(row["Tanggal Mulai"]);
  const fullName = cleanText(row["Nama Lengkap"]);
  const phone = normalizePhone(row["No WhatsApp"]);
  const email = normalizeEmail(row["Email"]);
  const city = cleanText(row["Kota"]);
  const initialPaymentStatus = mapPaymentToInitialStatus(row["Pembayaran"]);
  const durationType = cleanText(row["Durasi"]);
  const gender = mapGender(row["Gender"]);
  const className = buildClassName(program, preferredDay, preferredTime);

  return {
    id,
    legacyId: id,
    fullName,
    parentName: "",
    phone,
    email,
    city,
    preferredDay,
    preferredTime,
    registrationDate,
    paymentDate: registrationDate,
    scheduleSelectedDate: registrationDate,
    startDate,
    initialPaymentStatus,
    durationType,
    gender,
    program,
    className,
    teacher: "",
    status: IMPORT_DEFAULT_STATUS,
    riskNote: "Belum ada data operasional lanjutan",
    attendanceSummary: {
      totalPackage: 0,
      attended: 0,
      noShow: 0,
      remaining: 0
    },
    tahfizh: {
      latest: "",
      quality: "",
      nextTarget: "",
      note: ""
    },
    murajaah: {
      pages: "",
      quality: "",
      note: ""
    },
    billing: {
      currentStatus: "Unknown",
      nextDueDate: "",
      monthlyFee: ""
    },
    source: {
      importBatch: IMPORT_BATCH_LABEL,
      sourceName: path.basename(IMPORT_FILE),
      rowNumber: index + 2
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function getNormalizedStudents() {
  const rows = readRowsFromSheet();
  return rows
    .map((row, index) => normalizeStudentRow(row, index))
    .filter((item) => item.fullName && item.id);
}

async function batchSet(collectionName, items, getId) {
  const db = getDb();
  const chunkSize = 400;

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const batch = db.batch();

    chunk.forEach((item) => {
      const ref = db.doc(tenantDoc(collectionName, getId(item)));
      batch.set(ref, item, { merge: true });
    });

    await batch.commit();
  }
}

module.exports = {
  TENANT_ID,
  IMPORT_FILE,
  IMPORT_SHEET,
  IMPORT_DEFAULT_PROGRAM,
  IMPORT_DEFAULT_STATUS,
  IMPORT_BATCH_LABEL,
  resolveServiceAccountPath,
  loadServiceAccount,
  getAdminApp,
  getDb,
  tenantCollection,
  tenantDoc,
  toIsoDate,
  normalizePhone,
  normalizeEmail,
  cleanText,
  inferProgramFromId,
  buildClassName,
  mapPaymentToInitialStatus,
  mapGender,
  readRowsFromSheet,
  normalizeStudentRow,
  getNormalizedStudents,
  batchSet
};