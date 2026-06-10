import { useNavigate } from "react-router";
import { Search, Bell, User } from "lucide-react";
import { useState } from "react";
import { useNotificationCount } from "../../hooks/useNotificationCount";

interface TopbarProps {
  role: "business" | "provider";
  userName?: string;
  userEmail?: string;
}

export default function DesktopTopbar({ role, userName = "User", userEmail = "user@example.com" }: TopbarProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const { unreadCount: notificationCount } = useNotificationCount();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Implement search functionality
    console.log("Search:", searchQuery);
  };

  return (
    <header className="hidden lg:block lg:fixed lg:top-0 lg:right-0 lg:left-64 lg:h-20 lg:bg-white lg:border-b lg:border-border lg:z-40">
      <div className="h-full px-6 flex items-center justify-between">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${role === "business" ? "services, enquiries..." : "leads, projects, clients..."}`}
              className="w-full pl-12 pr-4 py-2.5 bg-accent rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </form>

        {/* Right Section */}
        <div className="flex items-center gap-4">
          {/* Notifications */}
          <button
            onClick={() => navigate(`/${role}/notifications`)}
            className="relative p-2 hover:bg-accent rounded-xl transition"
          >
            <Bell className="w-5 h-5 text-muted-foreground" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                {notificationCount}
              </span>
            )}
          </button>

          {/* User Profile */}
          <button
            onClick={() => navigate(`/${role}/profile`)}
            className="flex items-center gap-3 px-3 py-2 hover:bg-accent rounded-xl transition"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-primary to-purple-700 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="hidden xl:block text-left">
              <p className="text-sm font-semibold text-foreground">{userName}</p>
              <p className="text-xs text-muted-foreground capitalize">{role}</p>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
