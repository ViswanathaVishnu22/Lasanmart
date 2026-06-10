import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import {
  Edit,
  Share2,
  LogOut,
  MapPin,
  Briefcase,
  Users,
  Clock,
  Calendar,
  Shield,
  Globe,
  Mail,
  Phone,
  Instagram,
  Facebook,
  Linkedin,
  MessageCircle,
  AlertCircle,
  Camera,
  ArrowLeft,
} from "lucide-react";
import Card from "../../components/ui/Card";
import { getUserProfile, getAdminProfile } from "../../../services/profileService";
import { BusinessProfile, AdminProfile } from "../../../types/profile";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";

export default function ViewProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const { firebaseUser, currentUser, logout } = useAuth();
  const [profile, setProfile] = useState<BusinessProfile | AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Detect if we're on business or provider route
  const isBusinessRoute = location.pathname.startsWith('/business');
  const baseRoute = isBusinessRoute ? '/business' : '/provider';

  const userId = firebaseUser?.uid ?? "";

  useEffect(() => {
    if (userId) loadProfile();
  }, [userId, isBusinessRoute]);

  const loadProfile = async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const profileData = isBusinessRoute
        ? await getUserProfile(userId)
        : await getAdminProfile(userId);

      if (profileData) {
        setProfile(profileData);
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      toast.error("Failed to load profile. Using demo data.");
    } finally {
      setLoading(false);
    }
  };

  const isAdminProfile = (profile: BusinessProfile | AdminProfile | null): profile is AdminProfile => {
    return profile !== null && 'role' in profile;
  };

  const handleShare = () => {
    if (navigator.share && profile) {
      const title = isAdminProfile(profile) ? profile.fullName : (profile as BusinessProfile).businessName;
      navigator.share({
        title,
        text: `Check out ${title} on LaSan Mart`,
        url: window.location.href,
      });
    } else {
      toast.success("Link copied to clipboard!");
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed", error);
      toast.error("Could not sign you out. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="p-6 text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-orange-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Profile Not Found</h2>
          <p className="text-muted-foreground mb-4">
            Please complete your profile to continue
          </p>
          <button
            onClick={() => navigate(`${baseRoute}/profile/edit`)}
            className="px-6 py-2 bg-primary text-white rounded-xl"
          >
            Complete Profile
          </button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-6">
      {/* Header with Profile Image */}
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl lg:rounded-none">
        <div className="px-4 lg:px-8 pt-6 pb-16 lg:pb-20 safe-top lg:max-w-7xl lg:mx-auto">
          <div className="flex justify-between items-start mb-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-2xl font-bold">My Profile</h1>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleShare}
                className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition"
              >
                <Share2 className="w-5 h-5" />
              </button>
              <button
                onClick={() => navigate(`${baseRoute}/profile/edit`)}
                className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition"
              >
                <Edit className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex items-start gap-4 lg:gap-6">
            <div className="relative">
              <div className="w-24 h-24 lg:w-32 lg:h-32 bg-white/20 rounded-full flex items-center justify-center overflow-hidden">
                {profile.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-4xl lg:text-5xl">👤</span>
                )}
              </div>
              <button
                onClick={() => navigate(`${baseRoute}/profile/edit`)}
                className="absolute bottom-0 right-0 p-1.5 lg:p-2 bg-white text-primary rounded-full shadow-lg"
              >
                <Camera className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
              </button>
            </div>

            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl lg:text-2xl font-bold">{profile.fullName}</h2>
                {!isAdminProfile(profile) && (profile as BusinessProfile).isVerified && (
                  <Shield className="w-5 h-5 lg:w-6 lg:h-6 text-blue-400 fill-blue-400" />
                )}
              </div>
              {isAdminProfile(profile) ? (
                <>
                  <p className="text-white/80 text-sm lg:text-base mb-1 capitalize">{profile.role}</p>
                  {profile.department && (
                    <p className="text-white/70 text-xs lg:text-sm">{profile.department}</p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-white/80 text-sm lg:text-base mb-1">{(profile as BusinessProfile).businessName}</p>
                  <p className="text-white/70 text-xs lg:text-sm">{(profile as BusinessProfile).businessCategory}</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 lg:px-8 -mt-8 lg:-mt-12 space-y-4 lg:max-w-7xl lg:mx-auto">
        {/* Contact Information */}
        <Card className="p-5">
          <h3 className="font-bold mb-4">Contact Information</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm">{profile.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="text-sm">{profile.phone}</p>
              </div>
            </div>
            {!isAdminProfile(profile) && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs text-muted-foreground">Address</p>
                  <p className="text-sm">
                    {(profile as BusinessProfile).address}, {(profile as BusinessProfile).city}
                  </p>
                  <p className="text-sm">
                    {(profile as BusinessProfile).state} - {(profile as BusinessProfile).pincode}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Business Hours - Only for Business Profiles */}
        {!isAdminProfile(profile) && (profile as BusinessProfile).timings && (
          <Card className="p-5">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Business Hours
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Working Days</span>
                <span className="text-sm font-semibold">
                  {(profile as BusinessProfile).timings.workingDays.length} days/week
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Timings</span>
                <span className="text-sm font-semibold">
                  {(profile as BusinessProfile).timings.openTime} - {(profile as BusinessProfile).timings.closeTime}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {(profile as BusinessProfile).timings.workingDays.map((day) => (
                  <span key={day} className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full">
                    {day.slice(0, 3)}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* Service Areas - Only for Business Profiles */}
        {!isAdminProfile(profile) && (profile as BusinessProfile).serviceAreas && (
          <Card className="p-5">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Service Areas
            </h3>
            <div className="flex flex-wrap gap-2">
              {(profile as BusinessProfile).serviceAreas.map((area) => (
                <span key={area} className="px-3 py-1 bg-accent rounded-full text-sm">
                  {area}
                </span>
              ))}
            </div>
          </Card>
        )}

        {/* Social Links - Only for Business Profiles */}
        {!isAdminProfile(profile) && ((profile as BusinessProfile).website || (profile as BusinessProfile).instagram || (profile as BusinessProfile).facebook || (profile as BusinessProfile).linkedin || (profile as BusinessProfile).whatsappBusiness) && (
          <Card className="p-5">
            <h3 className="font-bold mb-4">Connect With Us</h3>
            <div className="grid grid-cols-2 gap-3">
              {(profile as BusinessProfile).website && (
                <a
                  href={(profile as BusinessProfile).website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-3 bg-accent rounded-xl hover:bg-accent/80 transition"
                >
                  <Globe className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium">Website</span>
                </a>
              )}
              {(profile as BusinessProfile).instagram && (
                <a
                  href={`https://instagram.com/${(profile as BusinessProfile).instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-3 bg-accent rounded-xl hover:bg-accent/80 transition"
                >
                  <Instagram className="w-5 h-5 text-pink-600" />
                  <span className="text-sm font-medium">Instagram</span>
                </a>
              )}
              {(profile as BusinessProfile).facebook && (
                <a
                  href={`https://facebook.com/${(profile as BusinessProfile).facebook}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-3 bg-accent rounded-xl hover:bg-accent/80 transition"
                >
                  <Facebook className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium">Facebook</span>
                </a>
              )}
              {(profile as BusinessProfile).linkedin && (
                <a
                  href={`https://linkedin.com/in/${(profile as BusinessProfile).linkedin}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-3 bg-accent rounded-xl hover:bg-accent/80 transition"
                >
                  <Linkedin className="w-5 h-5 text-blue-700" />
                  <span className="text-sm font-medium">LinkedIn</span>
                </a>
              )}
              {(profile as BusinessProfile).whatsappBusiness && (
                <a
                  href={`https://wa.me/${(profile as BusinessProfile).whatsappBusiness}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 p-3 bg-accent rounded-xl hover:bg-accent/80 transition"
                >
                  <MessageCircle className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium">WhatsApp</span>
                </a>
              )}
            </div>
          </Card>
        )}

        {/* Business Details - Only for Business Profiles */}
        {!isAdminProfile(profile) && (profile as BusinessProfile).gstNumber && (
          <Card className="p-5">
            <h3 className="font-bold mb-3">Business Details</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">GST Number</span>
                <span className="text-sm font-mono">{(profile as BusinessProfile).gstNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Member Since</span>
                <span className="text-sm">
                  {profile.createdAt?.toLocaleDateString("en-IN", {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </Card>
        )}

        {/* Admin Details - Only for Admin Profiles */}
        {isAdminProfile(profile) && (
          <Card className="p-5">
            <h3 className="font-bold mb-3">Account Details</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Account Status</span>
                <span className={`text-sm font-semibold ${profile.isActive ? 'text-green-600' : 'text-red-600'}`}>
                  {profile.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Member Since</span>
                <span className="text-sm">
                  {profile.createdAt?.toLocaleDateString("en-IN", {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>
          </Card>
        )}

        {/* Actions */}
        <div className="space-y-3 pt-4">
          <button
            onClick={() => navigate(`${baseRoute}/profile/edit`)}
            className="w-full py-3 bg-primary text-white rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <Edit className="w-5 h-5" />
            Edit Profile
          </button>

          <button
            onClick={handleLogout}
            className="w-full py-3 border-2 border-destructive text-destructive rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>

        <div className="text-center text-sm text-muted-foreground pt-4">
          <p className="mb-1">LaSan Mart v1.0.0</p>
          <p>© 2026 LaSan Mart. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
