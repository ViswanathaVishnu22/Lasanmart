import type pg from "pg";
import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { isAdminPhone, adminDisplayName } from "../config/adminPhones.js";
import { normalizePhoneE164 } from "../utils/phone.js";
import { hashPassword, rehashPasswordIfLegacy, verifyPassword } from "./password.service.js";
import { getUserById, getUserByPhone, type AppUserRecord } from "./user.service.js";
import { createAdminProfileStub } from "./profile.service.js";

interface CredentialRow {
  phone: string;
  password_hash: string;
  full_name: string;
}

const phoneDigits = (raw: string): string => normalizePhoneE164(raw).replace(/\D/g, "");

export const getAdminCredentialByPhone = async (rawPhone: string): Promise<CredentialRow | null> => {
  const digits = phoneDigits(rawPhone);
  const result = await pool.query<CredentialRow>(
    `SELECT phone, password_hash, full_name FROM admin_phone_credentials
     WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $1
        OR phone = $2
        OR phone = $3`,
    [digits, normalizePhoneE164(rawPhone), `+${digits}`],
  );
  return result.rows[0] ?? null;
};

export const verifyAdminPasswordForPhone = async (
  rawPhone: string,
  password: string,
): Promise<boolean> => {
  const cred = await getAdminCredentialByPhone(rawPhone);
  if (!cred) return false;
  return verifyPassword(password, cred.password_hash);
};

/** Upgrade stored hash when pepper was added after initial seed. */
export const upgradeAdminPasswordHashIfLegacy = async (
  rawPhone: string,
  password: string,
): Promise<void> => {
  const cred = await getAdminCredentialByPhone(rawPhone);
  if (!cred) return;

  const upgraded = rehashPasswordIfLegacy(password, cred.password_hash);
  if (!upgraded) return;

  const phone = normalizePhoneE164(rawPhone);
  await pool.query(
    `UPDATE admin_phone_credentials SET password_hash = $1, updated_at = NOW()
     WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $2
        OR phone = $3`,
    [upgraded, phone.replace(/\D/g, ""), phone],
  );
};

export const ensureAdminProviderUser = async (
  uid: string,
  rawPhone: string,
): Promise<AppUserRecord> => {
  if (!isAdminPhone(rawPhone)) {
    throw new ApiError(403, "Not an admin phone number");
  }

  const phone = normalizePhoneE164(rawPhone);
  const existingByUid = await getUserById(uid);
  if (existingByUid) {
    if (!["provider", "admin", "team_member"].includes(existingByUid.role)) {
      throw new ApiError(403, "This account is not an admin login");
    }
    return existingByUid;
  }

  const existingByPhone = await getUserByPhone(phone);
  if (existingByPhone && existingByPhone.uid !== uid) {
    throw new ApiError(409, "This phone is linked to another account. Contact support.");
  }

  const cred = await getAdminCredentialByPhone(phone);
  const name = cred?.full_name ?? adminDisplayName(phone);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const userResult = await client.query<{
      uid: string;
      phone: string;
      role: string;
      name: string;
      created_at: Date;
      updated_at: Date;
    }>(
      `INSERT INTO users (uid, phone, role, name)
       VALUES ($1, $2, 'provider', $3)
       RETURNING *`,
      [uid, phone, name],
    );

    await createAdminProfileStub(client, {
      uid,
      phone,
      fullName: name,
      role: "admin",
    });

    await client.query("COMMIT");

    const row = userResult.rows[0];
    return {
      uid: row.uid,
      phone: row.phone,
      role: row.role,
      name: row.name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const updateAdminPassword = async (
  rawPhone: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  if (!isAdminPhone(rawPhone)) {
    throw new ApiError(403, "Password change is only available for admin accounts");
  }

  if (newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters");
  }

  const valid = await verifyAdminPasswordForPhone(rawPhone, currentPassword);
  if (!valid) {
    throw new ApiError(401, "Current password is incorrect");
  }

  const phone = normalizePhoneE164(rawPhone);
  const newHash = hashPassword(newPassword);

  await pool.query(
    `UPDATE admin_phone_credentials SET password_hash = $1, updated_at = NOW()
     WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $2
        OR phone = $3`,
    [newHash, phone.replace(/\D/g, ""), phone],
  );
};
