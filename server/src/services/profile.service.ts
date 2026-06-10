import type pg from "pg";
import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";

export type LocationSource = "gps" | "manual";

export interface PreferredLocation {
  label: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  source: LocationSource;
  updatedAt: Date;
}

export interface BusinessProfileRecord {
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  profileImage?: string;
  businessName: string;
  businessCategory: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber?: string;
  website?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  whatsappBusiness?: string;
  serviceAreas: string[];
  timings: { openTime: string; closeTime: string; workingDays: string[] };
  preferredLocation?: PreferredLocation | null;
  rating: number;
  reviewsCount: number;
  isVerified: boolean;
  profileCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProfileRecord {
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  profileImage?: string;
  role: string;
  department: string;
  permissions: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface BusinessRow {
  uid: string;
  full_name: string;
  phone: string;
  email: string;
  profile_image: string | null;
  business_name: string;
  business_category: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gst_number: string | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  linkedin: string | null;
  whatsapp_business: string | null;
  service_areas: string[];
  timings: { openTime: string; closeTime: string; workingDays: string[] };
  preferred_location: PreferredLocation | null;
  rating: string;
  reviews_count: number;
  is_verified: boolean;
  profile_completed: boolean;
  created_at: Date;
  updated_at: Date;
}

interface AdminRow {
  uid: string;
  full_name: string;
  phone: string;
  email: string;
  profile_image: string | null;
  role: string;
  department: string;
  permissions: string[];
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const parsePreferredLocation = (raw: unknown): PreferredLocation | null => {
  if (!raw || typeof raw !== "object") return null;
  const loc = raw as PreferredLocation;
  if (!loc.label && !loc.city) return null;
  return {
    ...loc,
    updatedAt: loc.updatedAt ? new Date(loc.updatedAt) : new Date(),
  };
};

const toBusinessProfile = (row: BusinessRow): BusinessProfileRecord => ({
  uid: row.uid,
  fullName: row.full_name,
  phone: row.phone,
  email: row.email,
  profileImage: row.profile_image ?? undefined,
  businessName: row.business_name,
  businessCategory: row.business_category,
  address: row.address,
  city: row.city,
  state: row.state,
  pincode: row.pincode,
  gstNumber: row.gst_number ?? undefined,
  website: row.website ?? undefined,
  instagram: row.instagram ?? undefined,
  facebook: row.facebook ?? undefined,
  linkedin: row.linkedin ?? undefined,
  whatsappBusiness: row.whatsapp_business ?? undefined,
  serviceAreas: row.service_areas ?? [],
  timings: row.timings ?? { openTime: "09:00", closeTime: "18:00", workingDays: [] },
  preferredLocation: parsePreferredLocation(row.preferred_location),
  rating: Number(row.rating),
  reviewsCount: row.reviews_count,
  isVerified: row.is_verified,
  profileCompleted: row.profile_completed ?? false,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toAdminProfile = (row: AdminRow): AdminProfileRecord => ({
  uid: row.uid,
  fullName: row.full_name,
  phone: row.phone,
  email: row.email,
  profileImage: row.profile_image ?? undefined,
  role: row.role,
  department: row.department,
  permissions: row.permissions ?? [],
  isActive: row.is_active,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const createBusinessProfileStub = async (
  client: pg.PoolClient,
  input: { uid: string; phone: string; fullName: string },
): Promise<void> => {
  await client.query(
    `INSERT INTO business_profiles (uid, full_name, phone)
     VALUES ($1, $2, $3)
     ON CONFLICT (uid) DO NOTHING`,
    [input.uid, input.fullName, input.phone],
  );
};

export const createAdminProfileStub = async (
  client: pg.PoolClient,
  input: { uid: string; phone: string; fullName: string; role: string },
): Promise<void> => {
  await client.query(
    `INSERT INTO admin_profiles (uid, full_name, phone, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (uid) DO NOTHING`,
    [input.uid, input.fullName, input.phone, input.role],
  );
};

/** Required fields before a business owner can access the home screen. */
export const isBusinessProfileComplete = (profile: BusinessProfileRecord): boolean => {
  if (profile.profileCompleted) return true;
  return Boolean(
    profile.fullName?.trim() &&
      profile.email?.trim() &&
      profile.businessName?.trim() &&
      profile.businessCategory?.trim() &&
      profile.address?.trim() &&
      profile.city?.trim() &&
      profile.pincode?.trim() &&
      profile.serviceAreas?.length > 0 &&
      profile.whatsappBusiness?.trim(),
  );
};

export const getBusinessProfile = async (uid: string): Promise<BusinessProfileRecord | null> => {
  const result = await pool.query<BusinessRow>("SELECT * FROM business_profiles WHERE uid = $1", [uid]);
  if (result.rowCount === 0) return null;
  return toBusinessProfile(result.rows[0]);
};

export const getAdminProfile = async (uid: string): Promise<AdminProfileRecord | null> => {
  const result = await pool.query<AdminRow>("SELECT * FROM admin_profiles WHERE uid = $1", [uid]);
  if (result.rowCount === 0) return null;
  return toAdminProfile(result.rows[0]);
};

export const getPreferredLocation = async (uid: string): Promise<PreferredLocation | null> => {
  const profile = await getBusinessProfile(uid);
  return profile?.preferredLocation ?? null;
};

export interface UpdatePreferredLocationInput {
  label: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  source: LocationSource;
}

export const updatePreferredLocation = async (
  uid: string,
  input: UpdatePreferredLocationInput,
): Promise<PreferredLocation> => {
  const label = input.label.trim();
  const city = input.city.trim();
  const state = input.state.trim();

  if (!label && !city) {
    throw new ApiError(400, "label or city is required");
  }

  const preferredLocation: PreferredLocation = {
    label: label || `${city}${state ? `, ${state}` : ""}`,
    city,
    state,
    ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
    ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
    source: input.source,
    updatedAt: new Date(),
  };

  const exists = await getBusinessProfile(uid);
  if (!exists) throw new ApiError(404, "Business profile not found");

  await pool.query(
    `UPDATE business_profiles
     SET preferred_location = $1::jsonb, updated_at = NOW()
     WHERE uid = $2`,
    [JSON.stringify(preferredLocation), uid],
  );

  return preferredLocation;
};

export const updateBusinessProfile = async (
  uid: string,
  patch: Partial<BusinessProfileRecord>,
): Promise<BusinessProfileRecord> => {
  const existing = await getBusinessProfile(uid);
  if (!existing) throw new ApiError(404, "Business profile not found");

  const merged = { ...existing, ...patch, uid };
  const profileCompleted = isBusinessProfileComplete(merged);

  await pool.query(
    `UPDATE business_profiles SET
      full_name = $2, phone = $3, email = $4, profile_image = $5,
      business_name = $6, business_category = $7, address = $8, city = $9,
      state = $10, pincode = $11, gst_number = $12, website = $13,
      instagram = $14, facebook = $15, linkedin = $16, whatsapp_business = $17,
      service_areas = $18::jsonb, timings = $19::jsonb,
      profile_completed = $20, updated_at = NOW()
     WHERE uid = $1`,
    [
      uid,
      merged.fullName,
      merged.phone,
      merged.email,
      merged.profileImage ?? null,
      merged.businessName,
      merged.businessCategory,
      merged.address,
      merged.city,
      merged.state,
      merged.pincode,
      merged.gstNumber ?? null,
      merged.website ?? null,
      merged.instagram ?? null,
      merged.facebook ?? null,
      merged.linkedin ?? null,
      merged.whatsappBusiness ?? null,
      JSON.stringify(merged.serviceAreas),
      JSON.stringify(merged.timings),
      profileCompleted,
    ],
  );

  const updated = await getBusinessProfile(uid);
  if (!updated) throw new ApiError(500, "Failed to update profile");
  return updated;
};

export const updateAdminProfile = async (
  uid: string,
  patch: Partial<AdminProfileRecord>,
): Promise<AdminProfileRecord> => {
  const existing = await getAdminProfile(uid);
  if (!existing) throw new ApiError(404, "Admin profile not found");

  const merged = { ...existing, ...patch, uid };
  await pool.query(
    `UPDATE admin_profiles SET
      full_name = $2, phone = $3, email = $4, profile_image = $5,
      role = $6, department = $7, permissions = $8::jsonb, is_active = $9,
      updated_at = NOW()
     WHERE uid = $1`,
    [
      uid,
      merged.fullName,
      merged.phone,
      merged.email,
      merged.profileImage ?? null,
      merged.role,
      merged.department,
      JSON.stringify(merged.permissions),
      merged.isActive,
    ],
  );

  const updated = await getAdminProfile(uid);
  if (!updated) throw new ApiError(500, "Failed to update profile");
  return updated;
};
