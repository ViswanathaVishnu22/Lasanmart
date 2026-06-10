import type { DecodedIdToken } from "firebase-admin/auth";
import type { Request, Response, NextFunction } from "express";
import { adminAuth } from "../config/firebase-admin.js";
import { env } from "../config/env.js";
import { getUserRole } from "../services/user.service.js";
import { verifyAccessToken } from "../services/token.service.js";

const DEV_BEARER_TOKEN = "dev-local";

/**
 * Verifies Authorization Bearer token:
 * 1. Dev bypass token
 * 2. App access JWT (issued after OTP login)
 * 3. Firebase ID token (during OTP → session creation only)
 */
export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or invalid Authorization header" });
    return;
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Missing token" });
    return;
  }

  if (env.devSkipAuth && token === DEV_BEARER_TOKEN) {
    const uid = String(req.headers["x-dev-uid"] ?? "");
    const roleHeader = String(req.headers["x-dev-role"] ?? "");
    if (!uid) {
      res.status(401).json({ error: "Missing X-Dev-Uid header" });
      return;
    }
    const role = (await getUserRole(uid)) ?? roleHeader;
    req.user = { uid, phone_number: "+919800000000" } as DecodedIdToken;
    req.userRole = role || undefined;
    req.authType = "dev";
    next();
    return;
  }

  const accessPayload = verifyAccessToken(token);
  if (accessPayload) {
    req.user = { uid: accessPayload.uid, phone_number: "" } as DecodedIdToken;
    req.userRole = accessPayload.role;
    req.authType = "access";
    next();
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.userRole = await getUserRole(decoded.uid);
    req.authType = "firebase";
    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("ECONNREFUSED") || message.includes("password authentication")) {
      console.error("[auth] Database unavailable:", error);
      res.status(503).json({ error: "Database unavailable. Run npm run setup:db and start PostgreSQL." });
      return;
    }
    console.error("[auth] Token verification failed:", error);
    res.status(401).json({ error: "Invalid or expired token" });
  }
};

/** Restrict to Firebase OTP session (not access JWT). */
export const requireFirebaseAuth = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (req.authType !== "firebase" && req.authType !== "dev") {
    res.status(401).json({ error: "OTP verification required. Please verify your phone again." });
    return;
  }
  next();
};

/** Restrict route to specific roles from PostgreSQL users table. */
export const requireRole =
  (...allowedRoles: string[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.userRole || !allowedRoles.includes(req.userRole)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
