import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { isAdminPhone, adminDisplayName } from "../config/adminPhones.js";
import { normalizePhoneE164 } from "../utils/phone.js";
import { hashPassword, rehashPasswordIfLegacy, verifyPassword } from "./password.service.js";
import { getUserById, getUserByPhone, type AppUserRecord } from "./user.service.js";
import { createAdminProfileStub } from "./profile.service.js";
import {
  FULL_STAFF_PERMISSIONS,
  normalizeStaffPermissions,
  type StaffPermissions,
} from "../types/staff-permissions.js";

export type StaffLoginKind = "main_admin" | "team_member";

export interface StaffCredential {
  kind: StaffLoginKind;
  phone: string;
  passwordHash: string;
  fullName: string;
  email: string;
  roleTitle: string;
  permissions: StaffPermissions;
  mustChangePassword: boolean;
  isActive: boolean;
  staffId?: string;
  firebaseUid?: string | null;
}

interface AdminCredRow {
  phone: string;
  password_hash: string;
  full_name: string;
}

interface StaffRow {
  id: string;
  phone: string;
  password_hash: string;
  full_name: string;
  email: string;
  role_title: string;
  permissions: unknown;
  firebase_uid: string | null;
  must_change_password: boolean;
  is_active: boolean;
}

const phoneDigits = (raw: string): string => normalizePhoneE164(raw).replace(/\D/g, "");

export const isStaffLoginPhone = async (rawPhone: string): Promise<boolean> => {
  if (isAdminPhone(rawPhone)) return true;
  const cred = await getStaffTeamRowByPhone(rawPhone);
  return Boolean(cred?.is_active);
};

export const getStaffTeamRowByPhone = async (rawPhone: string): Promise<StaffRow | null> => {
  const digits = phoneDigits(rawPhone);
  const phone = normalizePhoneE164(rawPhone);
  const result = await pool.query<StaffRow>(
    `SELECT * FROM staff_team_members
     WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $1
        OR phone = $2
        OR phone = $3
     LIMIT 1`,
    [digits, phone, `+${digits}`],
  );
  return result.rows[0] ?? null;
};

const getAdminCredentialRow = async (rawPhone: string): Promise<AdminCredRow | null> => {
  const digits = phoneDigits(rawPhone);
  const phone = normalizePhoneE164(rawPhone);
  const result = await pool.query<AdminCredRow>(
    `SELECT phone, password_hash, full_name FROM admin_phone_credentials
     WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $1
        OR phone = $2
        OR phone = $3`,
    [digits, phone, `+${digits}`],
  );
  return result.rows[0] ?? null;
};

export const getStaffCredentialByPhone = async (
  rawPhone: string,
): Promise<StaffCredential | null> => {
  if (isAdminPhone(rawPhone)) {
    const admin = await getAdminCredentialRow(rawPhone);
    if (!admin) return null;
    return {
      kind: "main_admin",
      phone: normalizePhoneE164(rawPhone),
      passwordHash: admin.password_hash,
      fullName: admin.full_name,
      email: "",
      roleTitle: "Admin",
      permissions: FULL_STAFF_PERMISSIONS,
      mustChangePassword: false,
      isActive: true,
    };
  }

  const staff = await getStaffTeamRowByPhone(rawPhone);
  if (!staff || !staff.is_active) return null;

  return {
    kind: "team_member",
    phone: normalizePhoneE164(rawPhone),
    passwordHash: staff.password_hash,
    fullName: staff.full_name,
    email: staff.email,
    roleTitle: staff.role_title,
    permissions: normalizeStaffPermissions(staff.permissions),
    mustChangePassword: staff.must_change_password,
    isActive: staff.is_active,
    staffId: staff.id,
    firebaseUid: staff.firebase_uid,
  };
};

export const verifyStaffPasswordForPhone = async (
  rawPhone: string,
  password: string,
): Promise<boolean> => {
  const cred = await getStaffCredentialByPhone(rawPhone);
  if (!cred) return false;
  return verifyPassword(password, cred.passwordHash);
};

export const upgradeStaffPasswordHashIfLegacy = async (
  rawPhone: string,
  password: string,
): Promise<void> => {
  const phone = normalizePhoneE164(rawPhone);

  if (isAdminPhone(rawPhone)) {
    const admin = await getAdminCredentialRow(rawPhone);
    if (!admin) return;
    const upgraded = rehashPasswordIfLegacy(password, admin.password_hash);
    if (!upgraded) return;
    await pool.query(
      `UPDATE admin_phone_credentials SET password_hash = $1, updated_at = NOW()
       WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $2 OR phone = $3`,
      [upgraded, phone.replace(/\D/g, ""), phone],
    );
    return;
  }

  const staff = await getStaffTeamRowByPhone(rawPhone);
  if (!staff) return;
  const upgraded = rehashPasswordIfLegacy(password, staff.password_hash);
  if (!upgraded) return;
  await pool.query(
    `UPDATE staff_team_members SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
    [upgraded, staff.id],
  );
};

export const ensureStaffProviderUser = async (
  uid: string,
  rawPhone: string,
): Promise<AppUserRecord & { mustChangePassword: boolean; permissions: StaffPermissions | null }> => {
  const cred = await getStaffCredentialByPhone(rawPhone);
  if (!cred) {
    throw new ApiError(403, "Invalid login credentials");
  }

  const phone = normalizePhoneE164(rawPhone);
  const existingByUid = await getUserById(uid);

  if (existingByUid) {
    if (!["provider", "admin", "team_member"].includes(existingByUid.role)) {
      throw new ApiError(403, "This account is not a staff login");
    }
    if (cred.kind === "team_member" && cred.staffId) {
      await pool.query(
        `UPDATE staff_team_members SET firebase_uid = $1, updated_at = NOW() WHERE id = $2`,
        [uid, cred.staffId],
      );
    }
    return {
      ...existingByUid,
      mustChangePassword: cred.mustChangePassword,
      permissions: cred.kind === "main_admin" ? null : cred.permissions,
    };
  }

  const existingByPhone = await getUserByPhone(phone);
  if (existingByPhone && existingByPhone.uid !== uid) {
    throw new ApiError(409, "This phone is linked to another account. Contact support.");
  }

  const role = cred.kind === "main_admin" ? "provider" : "team_member";
  const name = cred.fullName || adminDisplayName(phone);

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
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [uid, phone, role, name],
    );

    await createAdminProfileStub(client, {
      uid,
      phone,
      fullName: name,
      role: cred.kind === "main_admin" ? "admin" : "staff",
    });

    if (cred.kind === "team_member" && cred.staffId) {
      await client.query(
        `UPDATE staff_team_members SET firebase_uid = $1, updated_at = NOW() WHERE id = $2`,
        [uid, cred.staffId],
      );
    }

    await client.query("COMMIT");

    const row = userResult.rows[0]!;
    return {
      uid: row.uid,
      phone: row.phone,
      role: row.role,
      name: row.name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      mustChangePassword: cred.mustChangePassword,
      permissions: cred.kind === "main_admin" ? null : cred.permissions,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/** First login — staff already authenticated with the one-time password. */
export const completeStaffInitialPassword = async (
  rawPhone: string,
  newPassword: string,
): Promise<void> => {
  const cred = await getStaffCredentialByPhone(rawPhone);
  if (!cred || cred.kind !== "team_member") {
    throw new ApiError(403, "Password setup is not available for this account");
  }
  if (!cred.mustChangePassword) {
    throw new ApiError(400, "Password setup is not required");
  }
  if (newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters");
  }
  if (!cred.staffId) throw new ApiError(404, "Staff account not found");

  await pool.query(
    `UPDATE staff_team_members
     SET password_hash = $1, must_change_password = FALSE, updated_at = NOW()
     WHERE id = $2`,
    [hashPassword(newPassword), cred.staffId],
  );
};

export const updateStaffPassword = async (
  rawPhone: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  const cred = await getStaffCredentialByPhone(rawPhone);
  if (!cred) {
    throw new ApiError(403, "Password change is not available for this account");
  }

  if (newPassword.length < 8) {
    throw new ApiError(400, "New password must be at least 8 characters");
  }

  const valid = verifyPassword(currentPassword, cred.passwordHash);
  if (!valid) {
    throw new ApiError(401, "Current password is incorrect");
  }

  const phone = normalizePhoneE164(rawPhone);
  const newHash = hashPassword(newPassword);

  if (cred.kind === "main_admin") {
    await pool.query(
      `UPDATE admin_phone_credentials SET password_hash = $1, updated_at = NOW()
       WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') = $2 OR phone = $3`,
      [newHash, phone.replace(/\D/g, ""), phone],
    );
    return;
  }

  if (!cred.staffId) throw new ApiError(404, "Staff account not found");

  await pool.query(
    `UPDATE staff_team_members
     SET password_hash = $1, must_change_password = FALSE, updated_at = NOW()
     WHERE id = $2`,
    [newHash, cred.staffId],
  );
};

export const getStaffPermissionsForUser = async (
  uid: string,
  phone: string,
): Promise<{ permissions: StaffPermissions | null; mustChangePassword: boolean; canChangePassword: boolean }> => {
  if (isAdminPhone(phone)) {
    return { permissions: null, mustChangePassword: false, canChangePassword: true };
  }

  const staff = await pool.query<StaffRow>(
    `SELECT * FROM staff_team_members WHERE firebase_uid = $1 OR phone = $2 LIMIT 1`,
    [uid, normalizePhoneE164(phone)],
  );

  const row = staff.rows[0];
  if (!row) {
    return { permissions: null, mustChangePassword: false, canChangePassword: false };
  }

  return {
    permissions: normalizeStaffPermissions(row.permissions),
    mustChangePassword: row.must_change_password,
    canChangePassword: true,
  };
};

export const assertStaffPermission = (
  permissions: StaffPermissions | null,
  key: keyof StaffPermissions,
): void => {
  if (permissions === null) return;
  if (!permissions[key]) {
    throw new ApiError(403, "You do not have access to this section");
  }
};

export const isMainAdminPhone = (phone: string): boolean => isAdminPhone(phone);
