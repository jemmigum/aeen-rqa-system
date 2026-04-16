import "server-only";

import { classes as mockClasses } from "@/lib/mock/data";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import {
  getServerCollectionRef,
  getServerDocRef,
} from "@/lib/firestore/server-collections";
import { isAdminConfigured } from "@/lib/firebase/admin";
import type { ClassOperationalSnapshot, ClassRecord } from "@/types/class";
import { buildClassOperationalSnapshots } from "@/lib/modules/classes/class-helpers";

function cleanText(value: unknown) {
  return String(value || "").trim();
}

function normalizeTimeValue(value: unknown) {
  return cleanText(value).replace(":", ".");
}

function buildGeneratedClassId(params: {
  teacherId: string;
  program: string;
  day: string;
  time: string;
}) {
  const teacherId = cleanText(params.teacherId).toLowerCase();
  const program = cleanText(params.program).toLowerCase();
  const day = cleanText(params.day).toLowerCase();
  const time = normalizeTimeValue(params.time).replace(".", "-");

  return `cls-auto__${teacherId}__${program}__${day}__${time}`;
}

function buildGeneratedClassName(params: {
  program: string;
  teacherName: string;
  day: string;
  time: string;
}) {
  const program = cleanText(params.program) || "Program";
  const teacherName = cleanText(params.teacherName) || "Guru";
  const day = cleanText(params.day) || "-";
  const time = normalizeTimeValue(params.time) || "-";

  return `${program} • ${teacherName} • ${day} • ${time}`;
}

function buildGeneratedSchedule(params: { day: string; time: string }) {
  const day = cleanText(params.day) || "-";
  const time = normalizeTimeValue(params.time) || "-";
  return `${day} • ${time}`;
}

type AssignmentLike = {
  id: string;
  studentId: string;
  studentName: string;
  program: string;
  slotIndex: number;
  day: string;
  time: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
};

type StudentLike = {
  id?: string;
  legacyId?: string;
  billing?: {
    currentStatus?: string;
  };
  riskLevel?: string;
};

export async function listClasses(
  tenantId = DEFAULT_TENANT_ID
): Promise<ClassRecord[]> {
  if (!isAdminConfigured()) {
    return mockClasses;
  }

  const collectionRef = getServerCollectionRef("classes", tenantId);
  if (!collectionRef) {
    return mockClasses;
  }

  const snapshot = await collectionRef.orderBy("name", "asc").limit(200).get();

  if (snapshot.empty) {
    return mockClasses;
  }

  return snapshot.docs.map((item) => item.data() as ClassRecord);
}

export async function upsertClass(
  record: ClassRecord,
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return {
      ok: true,
      mode: "mock" as const,
      record,
    };
  }

  const ref = getServerDocRef("classes", record.id, tenantId);
  if (!ref) {
    return {
      ok: true,
      mode: "mock" as const,
      record,
    };
  }

  await ref.set(
    {
      ...record,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return {
    ok: true,
    mode: "firestore" as const,
    record,
  };
}

export async function syncClassesFromStudentAssignments(
  tenantId = DEFAULT_TENANT_ID
) {
  if (!isAdminConfigured()) {
    return {
      ok: true,
      mode: "mock" as const,
      count: 0,
      records: [] as ClassRecord[],
    };
  }

  const assignmentsRef = getServerCollectionRef(
    "studentScheduleAssignments",
    tenantId
  );
  const classesRef = getServerCollectionRef("classes", tenantId);
  const studentsRef = getServerCollectionRef("students", tenantId);

  if (!assignmentsRef || !classesRef) {
    return {
      ok: false,
      mode: "firestore" as const,
      count: 0,
      records: [] as ClassRecord[],
    };
  }

  const [assignmentSnap, studentSnap, existingClassesSnap] = await Promise.all([
    assignmentsRef.where("isActive", "==", true).get(),
    studentsRef ? studentsRef.get() : Promise.resolve(null),
    classesRef.get(),
  ]);

  const activeAssignments = assignmentSnap.docs
    .map((doc) => doc.data() as AssignmentLike)
    .filter((item) => item.id !== "_bootstrap");

  const studentMap = new Map<string, StudentLike>();
  if (studentSnap) {
    studentSnap.docs.forEach((doc) => {
      const data = doc.data() as StudentLike;
      const keys = [doc.id, cleanText(data.id), cleanText(data.legacyId)].filter(
        Boolean
      );
      keys.forEach((key) => {
        studentMap.set(String(key), data);
      });
    });
  }

  const grouped = new Map<
    string,
    {
      id: string;
      name: string;
      program: string;
      teacherName: string;
      day: string;
      time: string;
      schedule: string;
      active: number;
      atRisk: number;
      unpaid: number;
    }
  >();

  for (const assignment of activeAssignments) {
    const teacherId = cleanText(assignment.teacherId);
    const teacherName = cleanText(assignment.teacherName);
    const program = cleanText(assignment.program);
    const day = cleanText(assignment.day);
    const time = normalizeTimeValue(assignment.time);
    const studentId = cleanText(assignment.studentId);

    if (!teacherId || !teacherName || !program || !day || !time) {
      continue;
    }

    const classId = buildGeneratedClassId({
      teacherId,
      program,
      day,
      time,
    });

    const student = studentMap.get(studentId);

    if (!grouped.has(classId)) {
      grouped.set(classId, {
        id: classId,
        name: buildGeneratedClassName({
          program,
          teacherName,
          day,
          time,
        }),
        program,
        teacherName,
        day,
        time,
        schedule: buildGeneratedSchedule({ day, time }),
        active: 0,
        atRisk: 0,
        unpaid: 0,
      });
    }

    const current = grouped.get(classId)!;
    current.active += 1;

    const riskLevel = cleanText(student?.riskLevel).toLowerCase();
    const billingStatus = cleanText(student?.billing?.currentStatus).toLowerCase();

    if (
      riskLevel === "warning" ||
      riskLevel === "high" ||
      riskLevel === "critical"
    ) {
      current.atRisk += 1;
    }

    if (
      billingStatus.includes("unpaid") ||
      billingStatus.includes("overdue") ||
      billingStatus.includes("belum")
    ) {
      current.unpaid += 1;
    }
  }

  const records: ClassRecord[] = Array.from(grouped.values()).map((item) => {
    const status =
      item.atRisk > 0 || item.unpaid > 0
        ? "Warning"
        : item.active > 0
          ? "Sehat"
          : "Regroup";

    return {
      id: item.id,
      name: item.name,
      program: item.program,
      teacher: item.teacherName,
      schedule: item.schedule,
      active: item.active,
      atRisk: item.atRisk,
      unpaid: item.unpaid,
      minCapacity: Math.max(item.active, 1),
      idealCapacity: Math.max(item.active, 1),
      maxCapacity: Math.max(item.active, 10),
      zoom: "",
      status,
    };
  });

  const existingGeneratedDocs = existingClassesSnap.docs.filter((doc) =>
    doc.id.startsWith("cls-auto__")
  );

  await Promise.all(existingGeneratedDocs.map((doc) => doc.ref.delete()));

  await Promise.all(
    records.map(async (record) => {
      const ref = getServerDocRef("classes", record.id, tenantId);
      if (!ref) return;

      await ref.set(
        {
          ...record,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    })
  );

  return {
    ok: true,
    mode: "firestore" as const,
    count: records.length,
    records,
  };
}

export async function getClassOperationalData(
  tenantId = DEFAULT_TENANT_ID
): Promise<ClassOperationalSnapshot[]> {
  const data = await listClasses(tenantId);
  return buildClassOperationalSnapshots(data);
}

export async function rebuildClassHealthSnapshots(
  tenantId = DEFAULT_TENANT_ID
) {
  const items = await getClassOperationalData(tenantId);

  if (!isAdminConfigured()) {
    return {
      ok: true,
      mode: "mock" as const,
      count: items.length,
      items,
    };
  }

  await Promise.all(
    items.map(async (item) => {
      const ref = getServerDocRef(
        "classHealthSnapshots",
        item.record.id,
        tenantId
      );
      if (!ref) return;

      await ref.set(
        {
          ...item,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    })
  );

  return {
    ok: true,
    mode: "firestore" as const,
    count: items.length,
    items,
  };
}