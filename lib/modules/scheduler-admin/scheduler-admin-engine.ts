import "server-only";

import fs from "node:fs";
import path from "node:path";
import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import {
  FieldValue,
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";
import {
  getSchedulerSettings,
  type SchedulerSettings,
} from "@/lib/modules/admin-settings-cms/repository";
import { getZoomSettings } from "@/lib/modules/zoom-admin/zoom-admin-repository";

type ServiceAccountShape = {
  project_id: string;
  client_email: string;
  private_key: string;
};

type ClassDoc = {
  id: string;
  name: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  dayIndexes: number[];
  startHour: number;
  startMinute: number;
  durationMinutes?: number;
  zoomLink?: string;
};

export type GeneratedScheduledSession = {
  id: string;
  tenantId: string;
  classId: string;
  className: string;
  teacherId: string;
  teacherName: string;
  sessionDate: string;
  startAt: string;
  endAt: string;
  zoomLink: string;
  source: "scheduler-admin";
  status: "scheduled";
  createdAt: string;
  updatedAt: string;
};

let adminApp: App | null = null;
let adminDb: Firestore | null = null;

function nowIso() {
  return new Date().toISOString();
}

function getServiceAccountPath() {
  return process.env.FIREBASE_SERVICE_ACCOUNT_PATH || "./serviceAccount.json";
}

function loadServiceAccount(): ServiceAccount {
  const filePath = path.resolve(process.cwd(), getServiceAccountPath());
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw) as ServiceAccountShape;

  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: parsed.private_key.replace(/\\n/g, "\n"),
  };
}

function getDb() {
  if (adminDb) return adminDb;

  if (!adminApp) {
    if (getApps().length > 0) {
      adminApp = getApps()[0] ?? null;
    }

    if (!adminApp) {
      const serviceAccount = loadServiceAccount();
      adminApp = initializeApp({
        credential: cert(serviceAccount),
      });
    }
  }

  adminDb = getFirestore(adminApp);
  return adminDb;
}

function parseDayIndex(value: unknown): number | null {
  if (typeof value === "number" && value >= 0 && value <= 6) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();

    const map: Record<string, number> = {
      minggu: 0,
      sunday: 0,
      senin: 1,
      monday: 1,
      selasa: 2,
      tuesday: 2,
      rabu: 3,
      wednesday: 3,
      kamis: 4,
      thursday: 4,
      jumat: 5,
      friday: 5,
      sabtu: 6,
      saturday: 6,
    };

    if (normalized in map) {
      return map[normalized];
    }

    const numeric = Number(normalized);
    if (!Number.isNaN(numeric) && numeric >= 0 && numeric <= 6) {
      return numeric;
    }
  }

  return null;
}

function extractDayIndexes(raw: Record<string, unknown>): number[] {
  const candidates: unknown[] = [];

  if (Array.isArray(raw.dayIndexes)) candidates.push(...raw.dayIndexes);
  if (Array.isArray(raw.days)) candidates.push(...raw.days);
  if (Array.isArray(raw.scheduleDays)) candidates.push(...raw.scheduleDays);
  if (raw.dayOfWeek !== undefined) candidates.push(raw.dayOfWeek);
  if (raw.day !== undefined) candidates.push(raw.day);

  const parsed = candidates
    .map(parseDayIndex)
    .filter((value): value is number => value !== null);

  return [...new Set(parsed)];
}

function parseTimeString(value: unknown): { hour: number; minute: number } | null {
  if (typeof value !== "string") return null;

  const match = value.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);

  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  return { hour, minute };
}

function extractStartTime(
  raw: Record<string, unknown>,
  scheduler: SchedulerSettings
): { hour: number; minute: number } {
  const fromTime =
    parseTimeString(raw.startTime) ||
    parseTimeString(raw.timeStart) ||
    parseTimeString(raw.scheduleTime) ||
    parseTimeString(raw.time);

  if (fromTime) {
    return fromTime;
  }

  const startHour =
    typeof raw.startHour === "number"
      ? raw.startHour
      : scheduler.operationalStartHour;

  const startMinute =
    typeof raw.startMinute === "number" ? raw.startMinute : 0;

  return {
    hour: Math.max(scheduler.operationalStartHour, Math.min(23, startHour)),
    minute: Math.max(0, Math.min(59, startMinute)),
  };
}

function extractZoomLink(raw: Record<string, unknown>): string | undefined {
  if (typeof raw.zoomLink === "string" && raw.zoomLink.trim()) {
    return raw.zoomLink.trim();
  }

  const zoomValue =
    typeof raw.zoom === "object" && raw.zoom !== null
      ? (raw.zoom as Record<string, unknown>)
      : null;

  if (
    zoomValue &&
    typeof zoomValue.link === "string" &&
    zoomValue.link.trim()
  ) {
    return zoomValue.link.trim();
  }

  return undefined;
}

function normalizeClassDoc(
  id: string,
  raw: Record<string, unknown>,
  scheduler: SchedulerSettings
): ClassDoc {
  const dayIndexes = extractDayIndexes(raw);
  const start = extractStartTime(raw, scheduler);

  return {
    id,
    name:
      (typeof raw.name === "string" && raw.name.trim()) ||
      (typeof raw.className === "string" && raw.className.trim()) ||
      (typeof raw.title === "string" && raw.title.trim()) ||
      `Kelas ${id}`,
    teacherId:
      (typeof raw.teacherId === "string" && raw.teacherId.trim()) ||
      (typeof raw.assignedTeacherId === "string" &&
        raw.assignedTeacherId.trim()) ||
      "",
    teacherName:
      (typeof raw.teacherName === "string" && raw.teacherName.trim()) ||
      (typeof raw.assignedTeacherName === "string" &&
        raw.assignedTeacherName.trim()) ||
      "",
    isActive:
      raw.isActive === false
        ? false
        : raw.status === "inactive" || raw.status === "archived"
          ? false
          : true,
    dayIndexes,
    startHour: start.hour,
    startMinute: start.minute,
    durationMinutes:
      typeof raw.durationMinutes === "number"
        ? raw.durationMinutes
        : typeof raw.sessionDurationMinutes === "number"
          ? raw.sessionDurationMinutes
          : undefined,
    zoomLink: extractZoomLink(raw),
  };
}

async function listOperationalClasses(
  tenantId: string,
  scheduler: SchedulerSettings
): Promise<ClassDoc[]> {
  const snapshot = await getDb()
    .collection(`tenants/${tenantId}/classes`)
    .get();

  return snapshot.docs
    .map((doc) =>
      normalizeClassDoc(doc.id, doc.data() as Record<string, unknown>, scheduler)
    )
    .filter((item) => item.isActive);
}

function addDays(base: Date, amount: number) {
  const next = new Date(base);
  next.setDate(next.getDate() + amount);
  return next;
}

function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function makeSessionId(
  classId: string,
  dateKey: string,
  hour: number,
  minute: number
) {
  return `${classId}_${dateKey.replace(/-/g, "")}_${String(hour).padStart(2, "0")}${String(minute).padStart(2, "0")}`;
}

function buildSessionWindow(params: {
  date: Date;
  startHour: number;
  startMinute: number;
  durationMinutes: number;
}) {
  const start = new Date(params.date);
  start.setHours(params.startHour, params.startMinute, 0, 0);

  const end = new Date(start);
  end.setMinutes(end.getMinutes() + params.durationMinutes);

  return {
    startAt: start.toISOString(),
    endAt: end.toISOString(),
  };
}

async function upsertGeneratedSessions(
  tenantId: string,
  items: GeneratedScheduledSession[]
) {
  const db = getDb();

  await Promise.all(
    items.map(async (item) => {
      const ref = db.doc(`tenants/${tenantId}/scheduledSessions/${item.id}`);
      await ref.set(
        {
          ...item,
          updatedAt: nowIso(),
          updatedBy: "scheduler-admin-engine",
        },
        { merge: true }
      );
    })
  );

  await db.doc(`tenants/${tenantId}/scheduledSessions/_meta`).set(
    {
      id: "_meta",
      isMeta: true,
      tenantId,
      lastGeneratedAt: nowIso(),
      totalGenerated: items.length,
      updatedAt: nowIso(),
      createdBy: "scheduler-admin-engine",
      generatedIds: items.map((item) => item.id).slice(0, 300),
      writeMarker: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

export async function generateAndPersistSessions(tenantId = "aeen-main"): Promise<{
  items: GeneratedScheduledSession[];
  scheduler: SchedulerSettings;
}> {
  const [scheduler, zoom] = await Promise.all([
    getSchedulerSettings(),
    getZoomSettings(tenantId),
  ]);

  if (!scheduler.autoGenerateEnabled) {
    return {
      items: [],
      scheduler,
    };
  }

  const classes = await listOperationalClasses(tenantId, scheduler);
  const horizonDays = Math.max(
    1,
    Number(scheduler.autoGenerateDaysAhead || 14)
  );
  const durationFallback = Math.max(
    15,
    Number(scheduler.defaultSessionDurationMinutes || 60)
  );

  const now = new Date();
  const items: GeneratedScheduledSession[] = [];

  for (const classItem of classes) {
    const activeDayIndexes =
      classItem.dayIndexes.length > 0
        ? classItem.dayIndexes
        : [addDays(now, 1).getDay()];

    for (let offset = 0; offset < horizonDays; offset += 1) {
      const date = addDays(now, offset);
      const dayIndex = date.getDay();

      if (!activeDayIndexes.includes(dayIndex)) {
        continue;
      }

      const durationMinutes = Math.max(
        15,
        Number(classItem.durationMinutes || durationFallback)
      );

      const window = buildSessionWindow({
        date,
        startHour: classItem.startHour,
        startMinute: classItem.startMinute,
        durationMinutes,
      });

      const startDate = new Date(window.startAt);

      if (startDate.getHours() < scheduler.operationalStartHour) continue;
      if (startDate.getHours() > scheduler.operationalEndHour) continue;

      const dateKey = toDateKey(date);
      const id = makeSessionId(
        classItem.id,
        dateKey,
        classItem.startHour,
        classItem.startMinute
      );

      items.push({
        id,
        tenantId,
        classId: classItem.id,
        className: classItem.name,
        teacherId: classItem.teacherId,
        teacherName: classItem.teacherName,
        sessionDate: dateKey,
        startAt: window.startAt,
        endAt: window.endAt,
        zoomLink: classItem.zoomLink || zoom.globalZoomLink || "",
        source: "scheduler-admin",
        status: "scheduled",
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    }
  }

  await upsertGeneratedSessions(tenantId, items);

  return {
    items,
    scheduler,
  };
}