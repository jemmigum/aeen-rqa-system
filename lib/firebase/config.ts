import { getFirebasePublicEnv } from "@/lib/firebase/env";

export function getFirebaseConfig() {
  const env = getFirebasePublicEnv();

  return {
    apiKey: env.apiKey,
    authDomain: env.authDomain,
    projectId: env.projectId,
    storageBucket: env.storageBucket,
    messagingSenderId: env.messagingSenderId,
    appId: env.appId,
  };
}