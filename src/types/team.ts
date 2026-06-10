import type { StaffPermissions } from "../types/staffPermissions";

export interface TeamMember {
  id: string;
  phone: string;
  fullName: string;
  email: string;
  roleTitle: string;
  permissions: StaffPermissions;
  isActive: boolean;
  mustChangePassword: boolean;
  firebaseUid: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientSummary {
  uid: string;
  ownerName: string;
  companyName: string;
  area: string;
  phone: string;
  email: string;
  profileCompleted: boolean;
  signedUpAt: string;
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
