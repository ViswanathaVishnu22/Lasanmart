import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { env } from "./env.js";

let app: App;

const initFirebaseAdmin = (): App => {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  if (env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey) {
    app = initializeApp({
      credential: cert({
        projectId: env.firebase.projectId,
        clientEmail: env.firebase.clientEmail,
        privateKey: env.firebase.privateKey,
      }),
    });
  } else if (env.firebase.credentialsPath) {
    const absolutePath = resolve(env.firebase.credentialsPath);
    let raw: string;
    try {
      raw = readFileSync(absolutePath, "utf8");
    } catch {
      throw new Error(
        `Firebase service account file not found at ${absolutePath}. ` +
          "Download it from Firebase Console → Project settings → Service accounts → Generate new private key, " +
          "save as server/serviceAccountKey.json, then restart npm run dev:server.",
      );
    }
    const serviceAccount = JSON.parse(raw) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
    app = initializeApp({
      credential: cert({
        projectId: serviceAccount.project_id,
        clientEmail: serviceAccount.client_email,
        privateKey: serviceAccount.private_key,
      }),
    });
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    app = initializeApp({ credential: applicationDefault() });
  } else {
    throw new Error(
      "Firebase Admin not configured. Set GOOGLE_APPLICATION_CREDENTIALS or " +
        "FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY in server/.env",
    );
  }

  return app;
};

/** Firebase Admin — used only to verify Auth ID tokens. All app data lives in PostgreSQL. */
export const firebaseApp = initFirebaseAdmin();
export const adminAuth = getAuth(firebaseApp);
