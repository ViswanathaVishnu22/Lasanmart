import { Outlet } from "react-router";
import BottomNav from "../components/BottomNav";
import ScrollToTop from "../components/ScrollToTop";
import DesktopSidebar from "../components/DesktopSidebar";
import DesktopTopbar from "../components/DesktopTopbar";
import { useAuth } from "../../hooks/useAuth";

export default function ServiceProviderLayout() {
  const { currentUser, firebaseUser } = useAuth();
  const userName = currentUser?.name || currentUser?.phone || "Service Provider";
  const userEmail = firebaseUser?.phoneNumber || currentUser?.phone || "";

  return (
    <div className="min-h-screen bg-background">
      <ScrollToTop />

      {/* Desktop Sidebar - Hidden on mobile */}
      <DesktopSidebar role="provider" />

      {/* Desktop Topbar - Hidden on mobile */}
      <DesktopTopbar role="provider" userName={userName} userEmail={userEmail} />

      {/* Main Content */}
      <div className="lg:ml-64 lg:mt-20">
        <Outlet />
      </div>

      {/* Mobile Bottom Nav - Hidden on desktop */}
      <div className="lg:hidden">
        <BottomNav role="provider" />
      </div>
    </div>
  );
}
