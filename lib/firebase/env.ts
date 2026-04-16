export type FirebasePublicEnv = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  tenantId: string;
  appEnv: string;
};

export function getFirebasePublicEnv(): FirebasePublicEnv {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId:
      process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
    tenantId: process.env.NEXT_PUBLIC_TENANT_ID ?? "aeen-main",
    appEnv: process.env.NEXT_PUBLIC_APP_ENV ?? "development",
  };
}

export function isFirebaseConfigured() {
  const env = getFirebasePublicEnv();

  return Boolean(
    env.apiKey &&
      env.authDomain &&
      env.projectId &&
      env.storageBucket &&
      env.messagingSenderId &&
      env.appId
  );
}