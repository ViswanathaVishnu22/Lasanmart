import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import {
  User,
  Bell,
  HelpCircle,
  Shield as ShieldIcon,
  Settings,
  LogOut,
  ChevronRight,
  ShoppingBag,
  Users,
  ArrowLeft,
  KeyRound,
} from "lucide-react";
import Card from "../../components/ui/Card";
import { getUserProfile, getAdminProfile } from "../../../services/profileService";
import { BusinessProfile, AdminProfile } from "../../../types/profile";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useNotificationCount } from "../../../hooks/useNotificationCount";

export default function ProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { firebaseUser, currentUser, logout } = useAuth();
  const [profile, setProfile] = useState<BusinessProfile | AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Detect if we're on business or provider route
  const isBusinessRoute = location.pathname.startsWith('/business');
  const baseRoute = isBusinessRoute ? '/business' : '/provider';

  const userId = firebaseUser?.uid ?? currentUser?.uid ?? "";
  const { unreadCount } = useNotificationCount();

  const displayName =
    profile?.fullName ||
    currentUser?.name ||
    (isBusinessRoute ? "Business Owner" : "Service Provider");
  const displayContact =
    profile?.email ||
    profile?.phone ||
    currentUser?.phone ||
    firebaseUser?.phoneNumber ||
    "";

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
      toast.error("Failed to load profile");
    } finally {
      setLoading(false);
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

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Profile Header */}
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
        <div className="px-4 pt-6 pb-8 safe-top">
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => navigate(-1)}
              className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-2xl font-bold">Profile</h1>
          </div>

          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center overflow-hidden">
              {profile?.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10" />
              )}
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">{displayName}</h2>
              <p className="text-white/80 text-sm">{displayContact || "Complete your profile"}</p>
              {!isBusinessRoute && profile && 'role' in profile && profile.role && (
                <p className="text-white/90 text-xs mt-1 capitalize bg-white/20 px-2 py-0.5 rounded inline-block">
                  {profile.role}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() => navigate(`${baseRoute}/profile/view`)}
            className="w-full py-2.5 bg-white/20 rounded-xl font-semibold hover:bg-white/30 transition"
          >
            View Profile
          </button>
        </div>
      </div>

      <div className="px-4 pt-6 space-y-6">
        {/* Account Section */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">Account</h3>
          <Card className="p-0 overflow-hidden">
            <button
              onClick={() => navigate(`${baseRoute}/profile/edit`)}
              className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition border-b border-border"
            >
              <User className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1 text-left font-medium">Edit Profile</span>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            {!isBusinessRoute && currentUser?.canChangeAdminPassword && (
              <button
                onClick={() => navigate(`${baseRoute}/profile/change-password`)}
                className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition border-b border-border"
              >
                <KeyRound className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1 text-left font-medium">Change Password</span>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            )}

            {isBusinessRoute && (
              <button
                onClick={() => navigate(`${baseRoute}/orders`)}
                className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition border-b border-border"
              >
                <ShoppingBag className="w-5 h-5 text-muted-foreground" />
                <span className="flex-1 text-left font-medium">My Orders</span>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            )}

            <button
              onClick={() => navigate(`${baseRoute}/notifications`)}
              className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition"
            >
              <Bell className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1 text-left font-medium">Notifications</span>
              {unreadCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </Card>
        </div>

        {/* Support Section */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground mb-3 px-2">Support</h3>
          <Card className="p-0 overflow-hidden">
            <button
              onClick={() => navigate(`${baseRoute}/help`)}
              className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition border-b border-border"
            >
              <HelpCircle className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1 text-left font-medium">Help Center</span>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            <button
              onClick={() => navigate(`${baseRoute}/privacy`)}
              className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition border-b border-border"
            >
              <ShieldIcon className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1 text-left font-medium">Privacy Policy</span>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>

            <button
              onClick={() => navigate(`${baseRoute}/settings`)}
              className="w-full px-4 py-4 flex items-center gap-3 hover:bg-accent transition"
            >
              <Settings className="w-5 h-5 text-muted-foreground" />
              <span className="flex-1 text-left font-medium">Settings</span>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </Card>
        </div>

        {/* Logout */}
        <Card className="p-0 overflow-hidden">
          <button
            onClick={handleLogout}
            className="w-full px-4 py-4 flex items-center gap-3 hover:bg-red-50 transition"
          >
            <LogOut className="w-5 h-5 text-red-600" />
            <span className="flex-1 text-left font-medium text-red-600">Log Out</span>
          </button>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground pt-4">
          <p className="mb-1">LaSan Mart v1.0.0</p>
          <p>© 2026 LaSan Mart. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}
