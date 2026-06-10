import crypto from "node:crypto";
import { env } from "../config/env.js";

export interface AccessTokenPayload {
  uid: string;
  role: string;
  type: "access";
  exp: number;
}

const b64url = (input: Buffer | string): string =>
  Buffer.from(input).toString("base64url");

const fromB64url = (input: string): string =>
  Buffer.from(input, "base64url").toString("utf8");

export const createAccessToken = (uid: string, role: string): string => {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      uid,
      role,
      type: "access",
      exp: Math.floor(Date.now() / 1000) + env.accessTokenTtlSeconds,
    } satisfies AccessTokenPayload),
  );
  const signature = crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return `${header}.${payload}.${signature}`;
};

export const verifyAccessToken = (token: string): AccessTokenPayload | null => {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const expected = crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`${header}.${payload}`)
    .digest("base64url");

  if (signature !== expected) return null;

  try {
    const data = JSON.parse(fromB64url(payload)) as AccessTokenPayload;
    if (data.type !== "access") return null;
    if (data.exp < Math.floor(Date.now() / 1000)) return null;
    if (!data.uid || !data.role) return null;
    return data;
  } catch {
    return null;
  }
};

export const generateRefreshToken = (): string =>
  crypto.randomBytes(48).toString("base64url");

export const hashToken = (token: string): string =>
  crypto.createHash("sha256").update(token).digest("hex");

export const getDeviceId = (): string => {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return crypto.randomBytes(16).toString("hex");
};
