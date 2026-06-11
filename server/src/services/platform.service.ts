import { pool } from "../db/pool.js";
import { getPreferredLocation, getBusinessProfile } from "./profile.service.js";
import { getUserById } from "./user.service.js";

export interface BusinessOwnerContext {
  uid: string;
  contactName: string;
  companyName: string;
  location: string;
}

export const getStaffUserIds = async (): Promise<string[]> => {
  const result = await pool.query<{ uid: string }>(
    `SELECT uid FROM users WHERE role IN ('admin', 'provider', 'team_member')`,
  );
  return result.rows.map((row) => row.uid);
};

export const getBusinessOwnerUserIds = async (): Promise<string[]> => {
  const result = await pool.query<{ uid: string }>(
    `SELECT uid FROM users WHERE role = 'business_owner'`,
  );
  return result.rows.map((row) => row.uid);
};

export const getBusinessOwnerContext = async (uid: string): Promise<BusinessOwnerContext> => {
  const [user, profile, preferredLocation] = await Promise.all([
    getUserById(uid),
    getBusinessProfile(uid),
    getPreferredLocation(uid),
  ]);

  const contactName = profile?.fullName?.trim() || user?.name?.trim() || "A business owner";
  const companyName = profile?.businessName?.trim() || contactName;
  const city = profile?.city?.trim() ?? "";
  const state = profile?.state?.trim() ?? "";
  const location =
    preferredLocation?.label ||
    (city && state ? `${city}, ${state}` : city || state || "Unknown location");

  return { uid, contactName, companyName, location };
};
