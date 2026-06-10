import type { DecodedIdToken } from "firebase-admin/auth";

declare global {
  namespace Express {
    interface Request {
      user?: DecodedIdToken;
      userRole?: string;
      authType?: "dev" | "access" | "firebase";
    }
  }
}

export {};
