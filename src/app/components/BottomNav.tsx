import { Home, ShoppingBag, FolderKanban, MessageCircle, User } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { motion } from "motion/react";
import { useStaffPermissions } from "../../hooks/useStaffPermissions";
import type { StaffPermissionKey } from "../../types/staffPermissions";

interface BottomNavProps {
  role: "business" | "provider";
}

interface NavItem {
  icon: typeof Home;
  label: string;
  path: string;
  permission?: StaffPermissionKey;
}

const BUSINESS_NAV: NavItem[] = [
  { icon: Home, label: "Home", path: "" },
  { icon: ShoppingBag, label: "Services", path: "marketplace" },
  { icon: FolderKanban, label: "My Cart", path: "projects" },
  { icon: MessageCircle, label: "Chat", path: "chat" },
  { icon: User, label: "Account", path: "profile" },
];

const PROVIDER_NAV: NavItem[] = [
  { icon: Home, label: "Home", path: "", permission: "home" },
  { icon: ShoppingBag, label: "Leads", path: "leads", permission: "leads" },
  { icon: FolderKanban, label: "Projects", path: "projects", permission: "projects" },
  { icon: MessageCircle, label: "Chat", path: "chat", permission: "chat" },
  { icon: User, label: "My Account", path: "profile" },
];

export default function BottomNav({ role }: BottomNavProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission, mustChangePassword } = useStaffPermissions();
  const basePath = `/${role}`;

  if (role === "provider" && mustChangePassword) {
    return null;
  }

  const navItems =
    role === "business"
      ? BUSINESS_NAV
      : PROVIDER_NAV.filter((item) => {
          if (item.path === "profile") return true;
          return item.permission ? hasPermission(item.permission) : true;
        });

  if (role === "provider" && navItems.length === 0) {
    return null;
  }

  const isActive = (path: string) => {
    if (path === "") {
      return location.pathname === basePath;
    }

    if (path === "marketplace") {
      return (
        location.pathname === `${basePath}/marketplace` ||
        location.pathname.startsWith(`${basePath}/marketplace/`) ||
        location.pathname.startsWith(`${basePath}/category/`) ||
        location.pathname.startsWith(`${basePath}/service/`)
      );
    }

    if (path === "leads") {
      return (
        location.pathname === `${basePath}/leads` ||
        location.pathname.startsWith(`${basePath}/leads/`) ||
        location.pathname.startsWith(`${basePath}/proposal/`)
      );
    }

    const fullPath = `${basePath}/${path}`;
    return location.pathname === fullPath || location.pathname.startsWith(`${fullPath}/`);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white border-t border-border safe-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const active = isActive(item.path);
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate(item.path ? `${basePath}/${item.path}` : basePath)}
              className="flex flex-col items-center justify-center gap-1 py-2 px-3 rounded-xl transition-colors flex-1"
            >
              <Icon className={`w-5 h-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
              <span
                className={`text-xs ${active ? "text-primary font-medium" : "text-muted-foreground"}`}
              >
                {item.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
