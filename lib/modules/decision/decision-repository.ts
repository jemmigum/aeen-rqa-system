import "server-only";

import { getServerCollectionRef } from "@/lib/firestore/server-collections";
import { DEFAULT_TENANT_ID } from "@/lib/firestore/paths";
import { getClassOpsSettings } from "@/lib/modules/admin-settings-cms/repository";

export type MergeDecisionItem = {
  id: string;
  classId: string;
  className: string;
  reason: string;
  studentCount: number;
  recommendedAction: "merge" | "split" | "review";
  targetClassId?: string;
  targetClassName?: string;
};

export type StudentAtRiskDecisionItem = {
  id: string;
  studentId: string;
  studentName: string;
  classId?: string;
  className?: string;
  reason: string;
  riskLevel: "low" | "medium" | "high";
  priority: "low" | "medium" | "high" | "critical";
  overdueInvoiceCount: number;
  outstandingAmount: number;
  criticalReminderCount: number;
};

export type TeacherToReviewDecisionItem = {
  id: string;
  teacherId: string;
  teacherName: string;
  classId?: string;
  className?: string;
  reason: string;
  severity: "low" | "medium" | "high";
};

export type DecisionOverview = {
  totalClassesToMerge: number;
  totalStudentsAtRisk: number;
  totalTeachersToReview: number;
};

type ClassLite = {
  id: string;
  name: string;
  isActive: boolean;
  currentStudentCount: number;
  teacherId?: string;
  teacherName?: string;
};

function normalizeClassLite(
  id: string,
  raw: Record<string, unknown>,
): ClassLite {
  const countCandidates = [
    raw.studentCount,
    raw.totalStudents,
    raw.activeStudentCount,
    raw.enrollmentCount,
  ];

  const currentStudentCount =
    countCandidates.find((value) => typeof value === "number") as
      | number
      | undefined;

  return {
    id,
    name:
      (typeof raw.name === "string" && raw.name.trim()) ||
      (typeof raw.className === "string" && raw.className.trim()) ||
      (typeof raw.title === "string" && raw.title.trim()) ||
      `Kelas ${id}`,
    isActive:
      raw.isActive === false
        ? false
        : raw.status === "inactive" || raw.status === "archived"
          ? false
          : true,
    currentStudentCount:
      typeof currentStudentCount === "number" ? currentStudentCount : 0,
    teacherId:
      (typeof raw.teacherId === "string" && raw.teacherId.trim()) || undefined,
    teacherName:
      (typeof raw.teacherName === "string" && raw.teacherName.trim()) ||
      undefined,
  };
}

async function listClasses(tenantId: string): Promise<ClassLite[]> {
  const collectionRef = getServerCollectionRef("classes", tenantId);
  if (!collectionRef) return [];

  const snapshot = await collectionRef.get();

  return snapshot.docs
    .map((doc) =>
      normalizeClassLite(doc.id, doc.data() as Record<string, unknown>),
    )
    .filter((item) => item.isActive);
}

async function countEnrollmentsByClass(
  tenantId: string,
): Promise<Map<string, number>> {
  const collectionRef = getServerCollectionRef("enrollments", tenantId);
  if (!collectionRef) return new Map();

  const snapshot = await collectionRef.get();
  const map = new Map<string, number>();

  for (const doc of snapshot.docs) {
    const raw = doc.data() as Record<string, unknown>;
    const classId =
      (typeof raw.classId === "string" && raw.classId.trim()) ||
      (typeof raw.targetClassId === "string" && raw.targetClassId.trim()) ||
      "";

    if (!classId) continue;

    const status =
      typeof raw.status === "string" ? raw.status.toLowerCase() : "active";

    if (["inactive", "cancelled", "archived", "completed"].includes(status)) {
      continue;
    }

    map.set(classId, (map.get(classId) || 0) + 1);
  }

  return map;
}

function pickMergeTarget(
  source: ClassLite,
  candidates: ClassLite[],
  maxHealthyClassCapacity: number,
): ClassLite | null {
  const validTargets = candidates
    .filter((item) => item.id !== source.id)
    .filter(
      (item) =>
        item.currentStudentCount + source.currentStudentCount <=
        maxHealthyClassCapacity,
    )
    .sort((a, b) => b.currentStudentCount - a.currentStudentCount);

  return validTargets[0] || null;
}

export async function getClassesToMergeDecision(
  tenantId = DEFAULT_TENANT_ID,
): Promise<MergeDecisionItem[]> {
  const [settings, classes, enrollmentMap] = await Promise.all([
    getClassOpsSettings(),
    listClasses(tenantId),
    countEnrollmentsByClass(tenantId),
  ]);

  const mergedClasses = classes.map((item) => ({
    ...item,
    currentStudentCount: enrollmentMap.get(item.id) ?? item.currentStudentCount,
  }));

  const items: MergeDecisionItem[] = [];

  for (const classItem of mergedClasses) {
    if (classItem.currentStudentCount <= settings.mergeBelowCount) {
      const target = pickMergeTarget(
        classItem,
        mergedClasses,
        settings.maxHealthyClassCapacity,
      );

      items.push({
        id: `merge-${classItem.id}`,
        classId: classItem.id,
        className: classItem.name,
        reason: `Jumlah siswa ${classItem.currentStudentCount} berada di bawah batas merge ${settings.mergeBelowCount}.`,
        studentCount: classItem.currentStudentCount,
        recommendedAction: target ? "merge" : "review",
        targetClassId: target?.id,
        targetClassName: target?.name,
      });
      continue;
    }

    if (classItem.currentStudentCount >= settings.splitAboveCount) {
      items.push({
        id: `split-${classItem.id}`,
        classId: classItem.id,
        className: classItem.name,
        reason: `Jumlah siswa ${classItem.currentStudentCount} melebihi batas split ${settings.splitAboveCount}.`,
        studentCount: classItem.currentStudentCount,
        recommendedAction: "split",
      });
      continue;
    }

    if (
      classItem.currentStudentCount < settings.minHealthyClassCapacity ||
      classItem.currentStudentCount > settings.maxHealthyClassCapacity
    ) {
      items.push({
        id: `review-${classItem.id}`,
        classId: classItem.id,
        className: classItem.name,
        reason: `Jumlah siswa ${classItem.currentStudentCount} berada di luar healthy range ${settings.minHealthyClassCapacity}-${settings.maxHealthyClassCapacity}.`,
        studentCount: classItem.currentStudentCount,
        recommendedAction: "review",
      });
    }
  }

  return items.sort((a, b) => a.studentCount - b.studentCount);
}

export async function getStudentsAtRiskDecision(
  tenantId = DEFAULT_TENANT_ID,
): Promise<StudentAtRiskDecisionItem[]> {
  const collectionRef = getServerCollectionRef("students", tenantId);
  if (!collectionRef) return [];

  const snapshot = await collectionRef.limit(300).get();
  const items: StudentAtRiskDecisionItem[] = [];

  for (const doc of snapshot.docs) {
    const raw = doc.data() as Record<string, unknown>;

    const attendanceSummary =
      typeof raw.attendanceSummary === "object" && raw.attendanceSummary !== null
        ? (raw.attendanceSummary as Record<string, unknown>)
        : {};

    const noShow = Number(attendanceSummary.noShow || 0);
    const remaining = Number(attendanceSummary.remaining || 0);

    const billing =
      typeof raw.billing === "object" && raw.billing !== null
        ? (raw.billing as Record<string, unknown>)
        : {};

    const billingStatus =
      typeof billing.currentStatus === "string"
        ? billing.currentStatus.toLowerCase()
        : "";

    const reasons: string[] = [];
    let overdueInvoiceCount = 0;
    let outstandingAmount = 0;
    let criticalReminderCount = 0;

    if (noShow >= 2) {
      reasons.push(`No show ${noShow} kali`);
      criticalReminderCount += 1;
    }

    if (remaining <= 1) {
      reasons.push(`Sisa paket ${remaining}`);
      criticalReminderCount += 1;
    }

    if (
      billingStatus.includes("overdue") ||
      billingStatus.includes("unpaid") ||
      billingStatus.includes("late")
    ) {
      reasons.push(`Status billing ${billing.currentStatus}`);
      overdueInvoiceCount = 1;
      outstandingAmount = Number(
        billing.outstandingAmount || billing.monthlyFee || 0,
      );
      criticalReminderCount += 1;
    }

    if (reasons.length === 0) continue;

    const priority: StudentAtRiskDecisionItem["priority"] =
      noShow >= 3 || (overdueInvoiceCount > 0 && criticalReminderCount >= 2)
        ? "critical"
        : overdueInvoiceCount > 0 || criticalReminderCount >= 2
          ? "high"
          : criticalReminderCount >= 1
            ? "medium"
            : "low";

    const riskLevel: StudentAtRiskDecisionItem["riskLevel"] =
      priority === "critical" || priority === "high"
        ? "high"
        : priority === "medium"
          ? "medium"
          : "low";

    items.push({
      id: `risk-${doc.id}`,
      studentId: doc.id,
      studentName:
        (typeof raw.fullName === "string" && raw.fullName.trim()) ||
        (typeof raw.name === "string" && raw.name.trim()) ||
        doc.id,
      classId:
        (typeof raw.classId === "string" && raw.classId.trim()) || undefined,
      className:
        (typeof raw.className === "string" && raw.className.trim()) || undefined,
      reason: reasons.join(" • "),
      riskLevel,
      priority,
      overdueInvoiceCount,
      outstandingAmount,
      criticalReminderCount,
    });
  }

  return items;
}

export async function getTeachersToReviewDecision(
  tenantId = DEFAULT_TENANT_ID,
): Promise<TeacherToReviewDecisionItem[]> {
  const collectionRef = getServerCollectionRef("teacherReportingStats", tenantId);
  if (!collectionRef) return [];

  const snapshot = await collectionRef.limit(200).get();
  const items: TeacherToReviewDecisionItem[] = [];

  for (const doc of snapshot.docs) {
    const raw = doc.data() as Record<string, unknown>;
    const missingReports = Number(raw.missingReports || raw.pendingReports || 0);
    const lateReports = Number(raw.lateReports || 0);

    if (missingReports <= 0 && lateReports <= 0) continue;

    items.push({
      id: `teacher-review-${doc.id}`,
      teacherId:
        (typeof raw.teacherId === "string" && raw.teacherId.trim()) || doc.id,
      teacherName:
        (typeof raw.teacherName === "string" && raw.teacherName.trim()) ||
        (typeof raw.name === "string" && raw.name.trim()) ||
        doc.id,
      classId:
        (typeof raw.classId === "string" && raw.classId.trim()) || undefined,
      className:
        (typeof raw.className === "string" && raw.className.trim()) || undefined,
      reason: `Missing report ${missingReports} • Late report ${lateReports}`,
      severity:
        missingReports >= 3 ? "high" : lateReports >= 2 ? "medium" : "low",
    });
  }

  return items;
}

export async function getDecisionOverview(
  tenantId = DEFAULT_TENANT_ID,
): Promise<DecisionOverview> {
  const [classesToMerge, studentsAtRisk, teachersToReview] = await Promise.all([
    getClassesToMergeDecision(tenantId),
    getStudentsAtRiskDecision(tenantId),
    getTeachersToReviewDecision(tenantId),
  ]);

  return {
    totalClassesToMerge: classesToMerge.length,
    totalStudentsAtRisk: studentsAtRisk.length,
    totalTeachersToReview: teachersToReview.length,
  };
}