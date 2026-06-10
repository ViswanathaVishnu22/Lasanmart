import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Camera,
  Save,
  Loader2,
  X,
  AlertCircle,
} from "lucide-react";
import Card from "../../components/ui/Card";
import CategorySelect from "../../components/ui/CategorySelect";
import { getUserProfile, saveUserProfile, uploadProfileImage } from "../../../services/profileService";
import { BusinessProfile, ProfileFormData } from "../../../types/profile";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { isBusinessProfileComplete } from "../../../utils/businessProfileCompletion";

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Puducherry",
];

interface EditProfileScreenProps {
  variant?: "edit" | "setup";
}

export default function EditProfileScreen({ variant = "edit" }: EditProfileScreenProps) {
  const isSetup = variant === "setup";
  const navigate = useNavigate();
  const { firebaseUser, currentUser } = useAuth();
  const userId = firebaseUser?.uid ?? "";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  const [formData, setFormData] = useState<ProfileFormData>({
    fullName: "",
    email: "",
    businessName: "",
    businessCategory: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    gstNumber: "",
    website: "",
    instagram: "",
    facebook: "",
    linkedin: "",
    whatsappBusiness: "",
    serviceAreas: "",
    openTime: "09:00",
    closeTime: "18:00",
    workingDays: [],
  });

  const [errors, setErrors] = useState<Partial<Record<keyof ProfileFormData, string>>>({});

  useEffect(() => {
    if (userId) loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const profileData = await getUserProfile(userId);

      if (profileData) {
        setProfile(profileData);
        setImagePreview(profileData.profileImage || "");

        if (isSetup && isBusinessProfileComplete(profileData)) {
          navigate("/business", { replace: true });
          return;
        }

        // Populate form data
        setFormData({
          fullName: profileData.fullName || "",
          email: profileData.email || "",
          businessName: profileData.businessName || "",
          businessCategory: profileData.businessCategory || "",
          address: profileData.address || "",
          city: profileData.city || "",
          state: profileData.state || "",
          pincode: profileData.pincode || "",
          gstNumber: profileData.gstNumber || "",
          website: profileData.website || "",
          instagram: profileData.instagram || "",
          facebook: profileData.facebook || "",
          linkedin: profileData.linkedin || "",
          whatsappBusiness: profileData.whatsappBusiness || "",
          serviceAreas: profileData.serviceAreas?.join(", ") || "",
          openTime: profileData.timings?.openTime || "09:00",
          closeTime: profileData.timings?.closeTime || "18:00",
          workingDays: profileData.timings?.workingDays || [],
        });
      } else if (currentUser) {
        // New user — no business_users doc yet; seed from auth profile.
        setFormData((prev) => ({
          ...prev,
          fullName: currentUser.name || prev.fullName,
        }));
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size should be less than 5MB");
        return;
      }

      if (!file.type.startsWith("image/")) {
        toast.error("Please select a valid image file");
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof ProfileFormData, string>> = {};

    if (!formData.fullName.trim()) newErrors.fullName = "Name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      newErrors.email = "Invalid email format";

    if (!formData.businessName.trim()) newErrors.businessName = "Business name is required";
    if (!formData.businessCategory) newErrors.businessCategory = "Category is required";
    if (!formData.address.trim()) newErrors.address = "Address is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.pincode.trim()) newErrors.pincode = "Pincode is required";
    else if (!/^\d{6}$/.test(formData.pincode)) newErrors.pincode = "Invalid pincode";

    if (isSetup) {
      if (!formData.serviceAreas.trim()) newErrors.serviceAreas = "Service areas are required";
      if (!formData.whatsappBusiness.trim()) {
        newErrors.whatsappBusiness = "WhatsApp business number is required";
      }
    } else {
      if (!formData.state) newErrors.state = "State is required";
      if (formData.gstNumber && !/^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/.test(formData.gstNumber)) {
        newErrors.gstNumber = "Invalid GST format";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error("Please fix the errors in the form");
      return;
    }

    try {
      setSaving(true);

      if (imageFile) {
        setUploadingImage(true);
        await uploadProfileImage(userId, imageFile);
        setUploadingImage(false);
      }

      await saveUserProfile(userId, formData);

      if (isSetup) {
        toast.success("Profile saved! Welcome to LaSan Mart.");
        navigate("/business", { replace: true });
        return;
      }

      toast.success("Profile updated successfully!");
      navigate(-1);
    } catch (error: any) {
      console.error("Error saving profile:", error);

      // Provide helpful error messages
      if (error.code === 'unavailable' || error.message?.includes('offline')) {
        toast.error("Cannot connect to Firebase. Check your internet connection.");
      } else if (error.code === 'permission-denied') {
        toast.error("Permission denied. Check Firebase security rules.");
      } else {
        toast.error("Failed to save profile. Using local storage for now.");
      }
    } finally {
      setSaving(false);
      setUploadingImage(false);
    }
  };

  const handleChange = (field: keyof ProfileFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const toggleWorkingDay = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter((d) => d !== day)
        : [...prev.workingDays, day],
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-primary animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white">
        <div className="px-4 py-4 flex items-center gap-3 safe-top">
          {!isSetup && (
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-white/10 rounded-xl transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="flex-1">
            <h1 className="text-xl font-bold">
              {isSetup ? "Complete Your Profile" : "Edit Profile"}
            </h1>
            {isSetup && (
              <p className="text-sm text-white/80 mt-0.5">
                Fill in the required fields to get started
              </p>
            )}
          </div>
          <button
            onClick={handleSave}
            disabled={saving || uploadingImage}
            className="px-4 py-2 bg-white/20 rounded-xl hover:bg-white/30 transition disabled:opacity-50 flex items-center gap-2"
          >
            {saving || uploadingImage ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="text-sm font-semibold">Save</span>
          </button>
        </div>
      </div>

      <div className="px-4 py-6 space-y-6">
        {/* Profile Picture Upload — optional during setup */}
        {!isSetup && (
        <Card className="p-6">
          <h3 className="font-bold mb-4">Profile Picture</h3>
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <div className="w-32 h-32 bg-gray-100 rounded-full flex items-center justify-center overflow-hidden">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-5xl">👤</span>
                )}
              </div>
              {imagePreview && (
                <button
                  onClick={handleRemoveImage}
                  className="absolute -top-2 -right-2 p-1.5 bg-red-500 text-white rounded-full shadow-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <label className="px-6 py-3 bg-primary text-white rounded-xl cursor-pointer hover:opacity-90 transition flex items-center gap-2">
              <Camera className="w-5 h-5" />
              <span className="font-semibold">
                {imagePreview ? "Change Photo" : "Upload Photo"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>

            <p className="text-xs text-muted-foreground text-center">
              Max file size: 5MB. Supported formats: JPG, PNG
            </p>
          </div>
        </Card>
        )}

        {/* Personal Information */}
        <Card className="p-6">
          <h3 className="font-bold mb-4">Personal Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange("fullName", e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.fullName ? "border-red-500" : "border-border"
                }`}
                placeholder="Enter your full name"
              />
              {errors.fullName && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.email ? "border-red-500" : "border-border"
                }`}
                placeholder="your.email@example.com"
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.email}
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* Business Information */}
        <Card className="p-6">
          <h3 className="font-bold mb-4">Business Information</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Business Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.businessName}
                onChange={(e) => handleChange("businessName", e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.businessName ? "border-red-500" : "border-border"
                }`}
                placeholder="Your Business Name"
              />
              {errors.businessName && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.businessName}
                </p>
              )}
            </div>

            <CategorySelect
              label="Business Category"
              value={formData.businessCategory}
              onChange={(value) => handleChange("businessCategory", value)}
              placeholder="Search your business category..."
              error={errors.businessCategory}
              required
            />

            <div>
              <label className="block text-sm font-medium mb-2">GST Number (Optional)</label>
              <input
                type="text"
                value={formData.gstNumber}
                onChange={(e) => handleChange("gstNumber", e.target.value.toUpperCase())}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.gstNumber ? "border-red-500" : "border-border"
                }`}
                placeholder="22AAAAA0000A1Z5"
              />
              {errors.gstNumber && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.gstNumber}
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* Address */}
        <Card className="p-6">
          <h3 className="font-bold mb-4">Address</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Street Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => handleChange("address", e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.address ? "border-red-500" : "border-border"
                }`}
                placeholder="123 Business Street"
              />
              {errors.address && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.address}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  City <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleChange("city", e.target.value)}
                  className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                    errors.city ? "border-red-500" : "border-border"
                  }`}
                  placeholder="Tirupati"
                />
                {errors.city && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.city}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Pincode <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={(e) => handleChange("pincode", e.target.value)}
                  className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                    errors.pincode ? "border-red-500" : "border-border"
                  }`}
                  placeholder="517501"
                />
                {errors.pincode && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.pincode}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                State {!isSetup && <span className="text-red-500">*</span>}
                {isSetup && <span className="text-muted-foreground font-normal"> (optional)</span>}
              </label>
              <select
                value={formData.state}
                onChange={(e) => handleChange("state", e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.state ? "border-red-500" : "border-border"
                }`}
              >
                <option value="">Select State</option>
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              {errors.state && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.state}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Service Areas {isSetup && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                value={formData.serviceAreas}
                onChange={(e) => handleChange("serviceAreas", e.target.value)}
                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                  errors.serviceAreas ? "border-red-500" : "border-border"
                }`}
                placeholder="Tirupati, Hyderabad, Vijayawada (comma-separated)"
              />
              {errors.serviceAreas && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors.serviceAreas}
                </p>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Enter cities/areas where you provide services, separated by commas
              </p>
            </div>

            {isSetup && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  WhatsApp Business Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.whatsappBusiness}
                  onChange={(e) => handleChange("whatsappBusiness", e.target.value)}
                  className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary ${
                    errors.whatsappBusiness ? "border-red-500" : "border-border"
                  }`}
                  placeholder="919876543210"
                />
                {errors.whatsappBusiness && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.whatsappBusiness}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Include country code (e.g., 919876543210 for India)
                </p>
              </div>
            )}
          </div>
        </Card>

        {!isSetup && (
        <>
        {/* Business Hours */}
        <Card className="p-6">
          <h3 className="font-bold mb-4">Business Hours</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Opening Time</label>
                <input
                  type="time"
                  value={formData.openTime}
                  onChange={(e) => handleChange("openTime", e.target.value)}
                  className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Closing Time</label>
                <input
                  type="time"
                  value={formData.closeTime}
                  onChange={(e) => handleChange("closeTime", e.target.value)}
                  className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-3">Working Days</label>
              <div className="flex flex-wrap gap-2">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleWorkingDay(day)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                      formData.workingDays.includes(day)
                        ? "bg-primary text-white"
                        : "bg-accent text-foreground"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Social Links */}
        <Card className="p-6">
          <h3 className="font-bold mb-4">Social Media & Website</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Website</label>
              <input
                type="url"
                value={formData.website}
                onChange={(e) => handleChange("website", e.target.value)}
                className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="https://yourbusiness.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Instagram Username</label>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">@</span>
                <input
                  type="text"
                  value={formData.instagram}
                  onChange={(e) => handleChange("instagram", e.target.value)}
                  className="flex-1 px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="yourbusiness"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Facebook Page</label>
              <input
                type="text"
                value={formData.facebook}
                onChange={(e) => handleChange("facebook", e.target.value)}
                className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="yourbusinesspage"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">LinkedIn Profile</label>
              <input
                type="text"
                value={formData.linkedin}
                onChange={(e) => handleChange("linkedin", e.target.value)}
                className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="your-profile"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">WhatsApp Business Number</label>
              <input
                type="tel"
                value={formData.whatsappBusiness}
                onChange={(e) => handleChange("whatsappBusiness", e.target.value)}
                className="w-full px-4 py-3 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="919876543210"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Include country code (e.g., 919876543210 for India)
              </p>
            </div>
          </div>
        </Card>
        </>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving || uploadingImage}
          className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {saving || uploadingImage ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              {uploadingImage ? "Uploading Image..." : "Saving..."}
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              {isSetup ? "Save & Continue" : "Save Changes"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
