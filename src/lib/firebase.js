import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const app = Object.values(config).every(Boolean)
  ? initializeApp(config)
  : null;
const db = app ? getFirestore(app) : null;
const functions = app ? getFunctions(app, import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || "us-central1") : null;
export async function call(name, data = {}) {
  if (!functions) throw new Error("Configure Firebase first.");
  return (await httpsCallable(functions, name)(data)).data;
}
export async function readRows(name, filters = []) {
  const snap = await getDocs(
    query(
      collection(db, name),
      ...filters.map(([f, op, v]) => where(f, op, v)),
    ),
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
}
export const revisionSources = (id) =>
  readRows("revision_sources", [["revision_id", "==", id]]);
