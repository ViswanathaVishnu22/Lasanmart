import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "../firebase/config";
import { apiFetch } from "../lib/apiClient";
import { BusinessProfile, ProfileFormData, AdminProfile } from "../types/profile";

const isFirebaseConfigured = () => {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  return apiKey && apiKey !== "AIzaSyDemoKey123" && !apiKey.includes("demo");
};

interface ApiBusinessProfile {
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
  rating: number;
  reviewsCount: number;
  isVerified: boolean;
  profileCompleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApiAdminProfile {
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  profileImage?: string;
  role: string;
  department: string;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

const toBusinessProfile = (p: ApiBusinessProfile): BusinessProfile => ({
  ...p,
  profileCompleted: p.profileCompleted ?? false,
  createdAt: new Date(p.createdAt),
  updatedAt: new Date(p.updatedAt),
});

const toAdminProfile = (p: ApiAdminProfile): AdminProfile => ({
  ...p,
  role: p.role as AdminProfile["role"],
  createdAt: new Date(p.createdAt),
  updatedAt: new Date(p.updatedAt),
});

export const getUserProfile = async (_uid: string): Promise<BusinessProfile | null> => {
  try {
    const { profile } = await apiFetch<{ profile: ApiBusinessProfile }>("/profiles/business/me");
    return toBusinessProfile(profile);
  } catch {
    return null;
  }
};

export const getAdminProfile = async (_uid: string): Promise<AdminProfile | null> => {
  try {
    const { profile } = await apiFetch<{ profile: ApiAdminProfile }>("/profiles/admin/me");
    return toAdminProfile(profile);
  } catch {
    return null;
  }
};

export const saveUserProfile = async (_uid: string, data: Partial<ProfileFormData>): Promise<void> => {
  const payload = {
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    businessName: data.businessName,
    businessCategory: data.businessCategory,
    address: data.address,
    city: data.city,
    state: data.state,
    pincode: data.pincode,
    gstNumber: data.gstNumber,
    website: data.website,
    instagram: data.instagram,
    facebook: data.facebook,
    linkedin: data.linkedin,
    whatsappBusiness: data.whatsappBusiness,
    serviceAreas:
      typeof data.serviceAreas === "string"
        ? data.serviceAreas.split(",").map((area) => area.trim()).filter(Boolean)
        : data.serviceAreas,
    timings: {
      openTime: data.openTime || "09:00",
      closeTime: data.closeTime || "18:00",
      workingDays: data.workingDays || [],
    },
  };

  await apiFetch("/profiles/business/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
};

export const uploadProfileImage = async (uid: string, file: File): Promise<string> => {
  if (!isFirebaseConfigured()) {
    const localURL = URL.createObjectURL(file);
    return localURL;
  }

  const storageRef = ref(storage, `profile_images/${uid}/${Date.now()}_${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(snapshot.ref);

  await apiFetch("/profiles/business/me", {
    method: "PATCH",
    body: JSON.stringify({ profileImage: downloadURL }),
  });

  return downloadURL;
};

export const deleteProfileImage = async (_uid: string, imageUrl: string): Promise<void> => {
  if (isFirebaseConfigured()) {
    const imageRef = ref(storage, imageUrl);
    await deleteObject(imageRef).catch(() => undefined);
  }

  await apiFetch("/profiles/business/me", {
    method: "PATCH",
    body: JSON.stringify({ profileImage: null }),
  });
};

export const calculateProfileCompletion = (profile: BusinessProfile | null): number => {
  if (!profile) return 0;

  const requiredFields = [
    "fullName",
    "email",
    "phone",
    "businessName",
    "businessCategory",
    "address",
    "city",
    "state",
    "pincode",
  ];

  const optionalFields = [
    "profileImage",
    "gstNumber",
    "website",
    "instagram",
    "facebook",
    "linkedin",
    "whatsappBusiness",
  ];

  let filledRequired = 0;
  let filledOptional = 0;

  requiredFields.forEach((field) => {
    if (profile[field as keyof BusinessProfile]) filledRequired++;
  });

  optionalFields.forEach((field) => {
    if (profile[field as keyof BusinessProfile]) filledOptional++;
  });

  const requiredPercentage = (filledRequired / requiredFields.length) * 70;
  const optionalPercentage = (filledOptional / optionalFields.length) * 30;

  return Math.round(requiredPercentage + optionalPercentage);
};
