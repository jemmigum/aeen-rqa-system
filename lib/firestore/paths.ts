export const DEFAULT_TENANT_ID =
  process.env.NEXT_PUBLIC_TENANT_ID ?? "aeen-main";

export function tenantRoot(tenantId = DEFAULT_TENANT_ID) {
  return `tenants/${tenantId}`;
}

export function tenantCollection(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID
) {
  return `${tenantRoot(tenantId)}/${collectionName}`;
}

export function tenantDoc(
  collectionName: string,
  docId: string,
  tenantId = DEFAULT_TENANT_ID
) {
  return `${tenantCollection(collectionName, tenantId)}/${docId}`;
}

export function tenantNestedCollection(params: {
  tenantId?: string;
  parentCollection: string;
  parentId: string;
  childCollection: string;
}) {
  const tenantId = params.tenantId ?? DEFAULT_TENANT_ID;

  return `${tenantRoot(tenantId)}/${params.parentCollection}/${params.parentId}/${params.childCollection}`;
}

export const firestoreCollections = {
  users: "users",
  students: "students",
  teachers: "teachers",
  studentScheduleAssignments: "studentScheduleAssignments",
  studentLearningHistory: "studentLearningHistory",
  studentLearningSnapshots: "studentLearningSnapshots",
  classes: "classes",
  enrollments: "enrollments",
  sessionReports: "sessionReports",
  attendanceLogs: "attendanceLogs",
  teacherTeachingLogs: "teacherTeachingLogs",
  teacherReportingStats: "teacherReportingStats",
  tahfizhLogs: "tahfizhLogs",
  murajaahLogs: "murajaahLogs",
  murajaahHeatmap: "murajaahHeatmap",
  invoices: "invoices",
  payments: "payments",
  reminderQueue: "reminderQueue",
  alerts: "alerts",
  classHealthSnapshots: "classHealthSnapshots",
} as const;