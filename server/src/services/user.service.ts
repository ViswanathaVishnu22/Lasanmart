import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { isAdminPhone } from "../config/adminPhones.js";
import { isStaffLoginPhone } from "./staff-auth.service.js";
import { normalizePhoneE164 } from "../utils/phone.js";
import { createAdminProfileStub, createBusinessProfileStub } from "./profile.service.js";

export interface AppUserRecord {
  uid: string;
  phone: string;
  role: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

interface UserRow {
  uid: string;
  phone: string;
  role: string;
  name: string;
  created_at: Date;
  updated_at: Date;
}

const toAppUser = (row: UserRow): AppUserRecord => ({
  uid: row.uid,
  phone: row.phone,
  role: row.role,
  name: row.name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const getUserById = async (uid: string): Promise<AppUserRecord | null> => {
  const result = await pool.query<UserRow>("SELECT * FROM users WHERE uid = $1", [uid]);
  if (result.rowCount === 0) return null;
  return toAppUser(result.rows[0]);
};

export const getUserRole = async (uid: string): Promise<string | undefined> => {
  const result = await pool.query<{ role: string }>("SELECT role FROM users WHERE uid = $1", [uid]);
  return result.rows[0]?.role;
};

/** Look up a registered user by phone (E.164 or local digits). */
export const getUserByPhone = async (rawPhone: string): Promise<AppUserRecord | null> => {
  const e164 = normalizePhoneE164(rawPhone);
  const digitsOnly = e164.replace(/\D/g, "");

  const result = await pool.query<UserRow>(
    `SELECT * FROM users
     WHERE phone = $1
        OR REPLACE(REPLACE(phone, ' ', ''), '+', '') = $2
        OR phone = $3`,
    [e164, digitsOnly, `+${digitsOnly}`],
  );

  if (result.rowCount === 0) return null;
  return toAppUser(result.rows[0]);
};

export const updateUserName = async (uid: string, name: string): Promise<void> => {
  await pool.query("UPDATE users SET name = $1, updated_at = NOW() WHERE uid = $2", [name, uid]);
};

export interface RegisterUserInput {
  uid: string;
  phone: string;
  role: string;
  name?: string;
}

/** First-time login: create user row + role-specific profile stub. */
export const registerUser = async (input: RegisterUserInput): Promise<AppUserRecord> => {
  const existing = await getUserById(input.uid);
  if (existing) return existing;

  const normalizedPhone = normalizePhoneE164(input.phone);
  if (isAdminPhone(normalizedPhone) || (await isStaffLoginPhone(normalizedPhone))) {
    throw new ApiError(403, "This phone number must sign in through the login page");
  }

  const phoneOwner = await getUserByPhone(normalizedPhone);
  if (phoneOwner) {
    throw new ApiError(409, "Phone number already registered");
  }

  const allowedRoles = ["business_owner", "provider", "admin", "team_member"];
  if (!allowedRoles.includes(input.role)) {
    throw new ApiError(400, "Invalid role");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const userResult = await client.query<UserRow>(
      `INSERT INTO users (uid, phone, role, name)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [input.uid, normalizedPhone, input.role, input.name ?? ""],
    );

    if (input.role === "business_owner") {
      await createBusinessProfileStub(client, {
        uid: input.uid,
        phone: normalizedPhone,
        fullName: input.name ?? "",
      });
    } else {
      await createAdminProfileStub(client, {
        uid: input.uid,
        phone: normalizedPhone,
        fullName: input.name ?? "",
        role: input.role === "provider" ? "owner" : input.role === "admin" ? "admin" : "staff",
      });
    }

    await client.query("COMMIT");
    return toAppUser(userResult.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
