import { collection } from "firebase/firestore";
import { db } from "@/lib/firebase/client";

export function getTestCollection() {
  if (!db) {
    throw new Error("Firebase client belum terkonfigurasi.");
  }

  return collection(db, "test");
}