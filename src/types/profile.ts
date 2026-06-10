export interface BusinessProfile {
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
  serviceAreas: string[]; // array of cities/areas
  timings: {
    openTime: string; // e.g., "09:00"
    closeTime: string; // e.g., "18:00"
    workingDays: string[]; // e.g., ["Monday", "Tuesday", ...]
  };
  rating: number;
  reviewsCount: number;
  isVerified: boolean;
  profileCompleted?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProfile {
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  profileImage?: string;
  role: 'owner' | 'admin' | 'manager' | 'staff';
  department?: string;
  permissions: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProfileFormData {
  fullName: string;
  email: string;
  businessName: string;
  businessCategory: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  website: string;
  instagram: string;
  facebook: string;
  linkedin: string;
  whatsappBusiness: string;
  serviceAreas: string;
  openTime: string;
  closeTime: string;
  workingDays: string[];
}
