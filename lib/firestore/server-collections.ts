import "server-only";

import { getAdminDb } from "@/lib/firebase/admin";
import {
  DEFAULT_TENANT_ID,
  tenantCollection,
  tenantDoc,
  tenantNestedCollection,
} from "@/lib/firestore/paths";

export function getServerCollectionPath(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID
) {
  return tenantCollection(collectionName, tenantId);
}

export function getServerDocPath(
  collectionName: string,
  docId: string,
  tenantId = DEFAULT_TENANT_ID
) {
  return tenantDoc(collectionName, docId, tenantId);
}

export function getServerNestedCollectionPath(params: {
  tenantId?: string;
  parentCollection: string;
  parentId: string;
  childCollection: string;
}) {
  return tenantNestedCollection(params);
}

export function getServerCollectionRef(
  collectionName: string,
  tenantId = DEFAULT_TENANT_ID
) {
  const db = getAdminDb();
  if (!db) return null;
  return db.collection(getServerCollectionPath(collectionName, tenantId));
}

export function getServerDocRef(
  collectionName: string,
  docId: string,
  tenantId = DEFAULT_TENANT_ID
) {
  const db = getAdminDb();
  if (!db) return null;
  return db.doc(getServerDocPath(collectionName, docId, tenantId));
}

export function getServerNestedCollectionRef(params: {
  tenantId?: string;
  parentCollection: string;
  parentId: string;
  childCollection: string;
}) {
  const db = getAdminDb();
  if (!db) return null;

  return db.collection(getServerNestedCollectionPath(params));
}