import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { getBusinessProfile } from "./profile.service.js";
import { getPreferredLocation } from "./profile.service.js";

export interface ClientSummary {
  uid: string;
  ownerName: string;
  companyName: string;
  area: string;
  phone: string;
  email: string;
  profileCompleted: boolean;
  signedUpAt: Date;
}

export interface ClientDetail extends ClientSummary {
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
  profileImage?: string;
  isVerified: boolean;
  rating: number;
  reviewsCount: number;
}

interface ClientRow {
  uid: string;
  phone: string;
  name: string;
  created_at: Date;
  full_name: string;
  business_name: string;
  email: string;
  city: string;
  state: string;
  profile_completed: boolean;
}

export const listBusinessClients = async (search?: string): Promise<ClientSummary[]> => {
  const result = await pool.query<ClientRow>(
    `SELECT u.uid, u.phone, u.name, u.created_at,
            bp.full_name, bp.business_name, bp.email, bp.city, bp.state, bp.profile_completed
     FROM users u
     LEFT JOIN business_profiles bp ON bp.uid = u.uid
     WHERE u.role = 'business_owner'
     ORDER BY u.created_at DESC`,
  );

  let rows = result.rows;

  if (search?.trim()) {
    const term = search.trim().toLowerCase();
    rows = rows.filter((row) => {
      const haystack = `${row.business_name} ${row.full_name} ${row.name} ${row.city} ${row.state} ${row.email} ${row.phone}`.toLowerCase();
      return haystack.includes(term);
    });
  }

  const summaries: ClientSummary[] = [];
  for (const row of rows) {
    const preferred = await getPreferredLocation(row.uid);
    const area =
      preferred?.label ||
      (row.city && row.state ? `${row.city}, ${row.state}` : row.city || row.state || "—");

    summaries.push({
      uid: row.uid,
      ownerName: row.full_name?.trim() || row.name?.trim() || "Business owner",
      companyName: row.business_name?.trim() || row.full_name?.trim() || row.name?.trim() || "—",
      area,
      phone: row.phone,
      email: row.email || "",
      profileCompleted: row.profile_completed,
      signedUpAt: row.created_at,
    });
  }

  return summaries;
};

export const getBusinessClientDetail = async (uid: string): Promise<ClientDetail> => {
  const profile = await getBusinessProfile(uid);
  if (!profile) throw new ApiError(404, "Client not found");

  const userResult = await pool.query<{ phone: string; name: string; created_at: Date }>(
    `SELECT phone, name, created_at FROM users WHERE uid = $1 AND role = 'business_owner'`,
    [uid],
  );
  const user = userResult.rows[0];
  if (!user) throw new ApiError(404, "Client not found");

  const preferred = await getPreferredLocation(uid);
  const area =
    preferred?.label ||
    (profile.city && profile.state
      ? `${profile.city}, ${profile.state}`
      : profile.city || profile.state || "—");

  return {
    uid: profile.uid,
    ownerName: profile.fullName || user.name || "Business owner",
    companyName: profile.businessName || profile.fullName || user.name || "—",
    area,
    phone: profile.phone || user.phone,
    email: profile.email,
    profileCompleted: profile.profileCompleted,
    signedUpAt: user.created_at,
    businessCategory: profile.businessCategory,
    address: profile.address,
    city: profile.city,
    state: profile.state,
    pincode: profile.pincode,
    gstNumber: profile.gstNumber,
    website: profile.website,
    instagram: profile.instagram,
    facebook: profile.facebook,
    linkedin: profile.linkedin,
    whatsappBusiness: profile.whatsappBusiness,
    serviceAreas: profile.serviceAreas,
    timings: profile.timings,
    profileImage: profile.profileImage,
    isVerified: profile.isVerified,
    rating: profile.rating,
    reviewsCount: profile.reviewsCount,
  };
};
