import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { normalizePhoneE164 } from "../utils/phone.js";
import { hashPassword } from "./password.service.js";
import { getUserByPhone } from "./user.service.js";
import {
  DEFAULT_NEW_STAFF_PERMISSIONS,
  normalizeStaffPermissions,
  type StaffPermissions,
} from "../types/staff-permissions.js";

export interface TeamMemberRecord {
  id: string;
  phone: string;
  fullName: string;
  email: string;
  roleTitle: string;
  permissions: StaffPermissions;
  isActive: boolean;
  mustChangePassword: boolean;
  firebaseUid: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface TeamRow {
  id: string;
  phone: string;
  full_name: string;
  email: string;
  role_title: string;
  permissions: unknown;
  is_active: boolean;
  must_change_password: boolean;
  firebase_uid: string | null;
  created_at: Date;
  updated_at: Date;
}

const toRecord = (row: TeamRow): TeamMemberRecord => ({
  id: row.id,
  phone: row.phone,
  fullName: row.full_name,
  email: row.email,
  roleTitle: row.role_title,
  permissions: normalizeStaffPermissions(row.permissions),
  isActive: row.is_active,
  mustChangePassword: row.must_change_password,
  firebaseUid: row.firebase_uid,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listTeamMembers = async (): Promise<TeamMemberRecord[]> => {
  const result = await pool.query<TeamRow>(
    `SELECT * FROM staff_team_members ORDER BY created_at DESC`,
  );
  return result.rows.map(toRecord);
};

export interface CreateTeamMemberInput {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  roleTitle: string;
  permissions: StaffPermissions;
  createdByUid: string;
}

export const createTeamMember = async (input: CreateTeamMemberInput): Promise<TeamMemberRecord> => {
  const phone = normalizePhoneE164(input.phone);

  const existingUser = await getUserByPhone(phone);
  if (existingUser) {
    throw new ApiError(409, "This phone number is already registered");
  }

  const existingStaff = await pool.query(`SELECT id FROM staff_team_members WHERE phone = $1`, [
    phone,
  ]);
  if (existingStaff.rows.length > 0) {
    throw new ApiError(409, "A team login already exists for this phone number");
  }

  if (input.password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters");
  }

  const result = await pool.query<TeamRow>(
    `INSERT INTO staff_team_members
       (phone, password_hash, full_name, email, role_title, permissions, created_by_uid, must_change_password)
     VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
     RETURNING *`,
    [
      phone,
      hashPassword(input.password),
      input.fullName.trim(),
      input.email.trim(),
      input.roleTitle.trim(),
      JSON.stringify(normalizeStaffPermissions(input.permissions)),
      input.createdByUid,
    ],
  );

  return toRecord(result.rows[0]!);
};

export const updateTeamMember = async (
  id: string,
  input: {
    fullName?: string;
    email?: string;
    roleTitle?: string;
    permissions?: StaffPermissions;
    isActive?: boolean;
    password?: string;
  },
): Promise<TeamMemberRecord> => {
  const existing = await pool.query<TeamRow>(`SELECT * FROM staff_team_members WHERE id = $1`, [id]);
  const row = existing.rows[0];
  if (!row) throw new ApiError(404, "Team member not found");

  const passwordHash = input.password?.trim()
    ? hashPassword(input.password.trim())
    : null;

  const result = await pool.query<TeamRow>(
    `UPDATE staff_team_members SET
       full_name = COALESCE($2, full_name),
       email = COALESCE($3, email),
       role_title = COALESCE($4, role_title),
       permissions = COALESCE($5, permissions),
       is_active = COALESCE($6, is_active),
       password_hash = COALESCE($7, password_hash),
       must_change_password = CASE WHEN $7 IS NOT NULL THEN TRUE ELSE must_change_password END,
       updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      input.fullName?.trim() ?? null,
      input.email?.trim() ?? null,
      input.roleTitle?.trim() ?? null,
      input.permissions ? JSON.stringify(normalizeStaffPermissions(input.permissions)) : null,
      input.isActive ?? null,
      passwordHash,
    ],
  );

  return toRecord(result.rows[0]!);
};

export const deleteTeamMember = async (id: string): Promise<void> => {
  const result = await pool.query(`DELETE FROM staff_team_members WHERE id = $1`, [id]);
  if (result.rowCount === 0) throw new ApiError(404, "Team member not found");
};

export { DEFAULT_NEW_STAFF_PERMISSIONS };
