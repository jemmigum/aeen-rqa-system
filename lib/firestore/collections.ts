import { collection, doc } from "firebase/firestore";
import { getDb } from "@/lib/firebase/client";
import {
  DEFAULT_TENANT_ID,
  firestoreCollections,
  tenantCollection,
  tenantDoc,
} from "@/lib/firestore/paths";

export function getTenantCollectionRef(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID
) {
  const db = getDb();
  if (!db) return null;

  return collection(db, tenantCollection(collectionName, tenantId));
}

export function getTenantDocRef(
  collectionName: string,
  docId: string,
  tenantId = DEFAULT_TENANT_ID
) {
  const db = getDb();
  if (!db) return null;

  return doc(db, tenantDoc(collectionName, docId, tenantId));
}

export function getStudentsCollection(tenantId = DEFAULT_TENANT_ID) {
  return getTenantCollectionRef(firestoreCollections.students, tenantId);
}

export function getTeachersCollection(tenantId = DEFAULT_TENANT_ID) {
  return getTenantCollectionRef(firestoreCollections.teachers, tenantId);
}

export function getStudentScheduleAssignmentsCollection(
  tenantId = DEFAULT_TENANT_ID
) {
  return getTenantCollectionRef(
    firestoreCollections.studentScheduleAssignments,
    tenantId
  );
}

export function getClassesCollection(tenantId = DEFAULT_TENANT_ID) {
  return getTenantCollectionRef(firestoreCollections.classes, tenantId);
}

export function getInvoicesCollection(tenantId = DEFAULT_TENANT_ID) {
  return getTenantCollectionRef(firestoreCollections.invoices, tenantId);
}

export function getReminderQueueCollection(tenantId = DEFAULT_TENANT_ID) {
  return getTenantCollectionRef(firestoreCollections.reminderQueue, tenantId);
}

export function getClassHealthSnapshotCollection(
  tenantId = DEFAULT_TENANT_ID
) {
  return getTenantCollectionRef(
    firestoreCollections.classHealthSnapshots,
    tenantId
  );
}