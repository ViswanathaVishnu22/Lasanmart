import crypto from "node:crypto";
import { env } from "../config/env.js";

const KEY_LEN = 64;

/** Derive a one-way password hash (scrypt + unique salt). Not reversible encryption. */
const deriveHash = (password: string, salt: string): string => {
  const material = env.passwordPepper ? `${password}${env.passwordPepper}` : password;
  return crypto.scryptSync(material, salt, KEY_LEN).toString("hex");
};

/** Legacy hashes created before pepper was configured. */
const deriveLegacyHash = (password: string, salt: string): string =>
  crypto.scryptSync(password, salt, KEY_LEN).toString("hex");

export const hashPassword = (password: string): string => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = deriveHash(password, salt);
  return `${salt}:${hash}`;
};

export const verifyPassword = (password: string, stored: string): boolean => {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;

  const candidates = [deriveHash(password, salt)];
  if (env.passwordPepper) {
    candidates.push(deriveLegacyHash(password, salt));
  }

  const expected = Buffer.from(hash, "hex");
  for (const candidate of candidates) {
    try {
      const actual = Buffer.from(candidate, "hex");
      if (expected.length === actual.length && crypto.timingSafeEqual(expected, actual)) {
        return true;
      }
    } catch {
      /* length mismatch — try next candidate */
    }
  }
  return false;
};

/** Re-hash with current pepper settings after a successful legacy verification. */
export const rehashPasswordIfLegacy = (password: string, stored: string): string | null => {
  if (!env.passwordPepper) return null;
  const [salt] = stored.split(":");
  if (!salt) return null;
  const legacy = deriveLegacyHash(password, salt);
  const [, hash] = stored.split(":");
  if (legacy !== hash) return null;
  return hashPassword(password);
};
