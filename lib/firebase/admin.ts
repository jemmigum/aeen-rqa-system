import fs from "fs";
import path from "path";
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type App,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import {
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";
import {
  getStorage,
  type Storage,
} from "firebase-admin/storage";

type ServiceAccountLike = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

function resolveServiceAccount(): ServiceAccountLike | null {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH?.trim();

  if (serviceAccountPath) {
    const absolutePath = path.isAbsolute(serviceAccountPath)
      ? serviceAccountPath
      : path.join(process.cwd(), serviceAccountPath);

    if (fs.existsSync(absolutePath)) {
      const raw = fs.readFileSync(absolutePath, "utf8");
      return JSON.parse(raw) as ServiceAccountLike;
    }
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "";
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || "";
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

  if (projectId && clientEmail && privateKey) {
    return {
      project_id: projectId,
      client_email: clientEmail,
      private_key: privateKey,
    };
  }

  return null;
}

function resolveStorageBucket() {
  return (
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    ""
  ).trim();
}

let cachedApp: App | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;
let cachedStorage: Storage | null = null;

function initAdminApp() {
  if (cachedApp) {
    return cachedApp;
  }

  const existing = getApps()[0];
  if (existing) {
    cachedApp = existing;
    return cachedApp;
  }

  const serviceAccount = resolveServiceAccount();
  const storageBucket = resolveStorageBucket();

  if (
    serviceAccount?.project_id &&
    serviceAccount.client_email &&
    serviceAccount.private_key
  ) {
    cachedApp = initializeApp({
      credential: cert({
        projectId: serviceAccount.project_id,
        clientEmail: serviceAccount.client_email,
        privateKey: serviceAccount.private_key,
      }),
      ...(storageBucket ? { storageBucket } : {}),
    });
    return cachedApp;
  }

  cachedApp = initializeApp({
    credential: applicationDefault(),
    ...(storageBucket ? { storageBucket } : {}),
  });

  return cachedApp;
}

export function getAdminApp(): App | null {
  try {
    return initAdminApp();
  } catch (error) {
    console.error('Failed to initialize Firebase Admin app in "@/lib/firebase/admin":', error);
    return null;
  }
}

export function getAdminDb(): Firestore | null {
  try {
    if (cachedDb) return cachedDb;

    const app = getAdminApp();
    if (!app) return null;

    cachedDb = getFirestore(app);
    return cachedDb;
  } catch (error) {
    console.error('Firestore admin instance tidak ditemukan di "@/lib/firebase/admin".', error);
    return null;
  }
}

export function getAdminAuth(): Auth | null {
  try {
    if (cachedAuth) return cachedAuth;

    const app = getAdminApp();
    if (!app) return null;

    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch (error) {
    console.error('Firebase Admin Auth instance tidak ditemukan di "@/lib/firebase/admin".', error);
    return null;
  }
}

export function getAdminStorage(): Storage | null {
  try {
    if (cachedStorage) return cachedStorage;

    const app = getAdminApp();
    if (!app) return null;

    cachedStorage = getStorage(app);
    return cachedStorage;
  } catch (error) {
    console.error('Firebase Admin Storage instance tidak ditemukan di "@/lib/firebase/admin".', error);
    return null;
  }
}

export function isAdminConfigured() {
  return Boolean(getAdminApp() && getAdminDb());
}

// Export alias untuk kompatibilitas kode lama dan baru
export const app = getAdminApp();
export const admin = app;

export const db = getAdminDb();
export const adminDb = db;
export const firestore = db;

export const auth = getAdminAuth();
export const adminAuth = auth;

export const storage = getAdminStorage();
export const adminStorage = storage;