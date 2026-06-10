/**
 * Firebase client — Auth (+ Storage for profile images until S3 migration).
 * All application data lives in PostgreSQL via the Node.js API.
 */
import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  setPersistence,
  type Auth,
} from "firebase/auth";
import { getStorage, type FirebaseStorage } from "firebase/storage";

export const isFirebaseConfigured: boolean = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID &&
    import.meta.env.VITE_FIREBASE_APP_ID,
);

if (!isFirebaseConfigured) {
  console.warn(
    "[firebase] Missing VITE_FIREBASE_* environment variables. " +
      "Copy `.env.example` to `.env` and fill it in. Phone-OTP login will not work until then.",
  );
}

const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "missing-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "missing.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "missing-project",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "missing.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "0",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:0:web:missing",
};

export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth: Auth = getAuth(app);
export const storage: FirebaseStorage = getStorage(app);

export const persistenceReady: Promise<void> = setPersistence(auth, browserLocalPersistence).catch(
  (error: unknown) => {
    console.error("[firebase] Failed to set auth persistence", error);
  },
);

export default app;
