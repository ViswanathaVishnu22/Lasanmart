import type { BusinessProfile } from "../types/profile";

/** Fields required before a business owner can access the home screen. */
export const isBusinessProfileComplete = (profile: BusinessProfile | null): boolean => {
  if (!profile) return false;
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

export const BUSINESS_PROFILE_SETUP_PATH = "/business/profile/setup";
