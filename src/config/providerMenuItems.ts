import {
  Home,
  AlertCircle,
  Briefcase,
  MessageSquare,
  Tag,
  User,
  Users,
  Building2,
  type LucideIcon,
} from "lucide-react";
import type { StaffPermissionKey } from "../types/staffPermissions";

export interface ProviderMenuItem {
  icon: LucideIcon;
  label: string;
  path: string;
  permission?: StaffPermissionKey;
}

/** Side drawer menu items for provider/admin screens. */
export const PROVIDER_SIDE_MENU_ITEMS: ProviderMenuItem[] = [
  { icon: Home, label: "Home", path: "/provider", permission: "home" },
  { icon: AlertCircle, label: "Leads", path: "/provider/leads", permission: "leads" },
  { icon: Briefcase, label: "Our Projects", path: "/provider/projects", permission: "projects" },
  { icon: MessageSquare, label: "Chats", path: "/provider/chat", permission: "chat" },
  { icon: Tag, label: "Ads & Offers", path: "/provider/ads-offers", permission: "adsOffers" },
  { icon: Briefcase, label: "Services", path: "/provider/services", permission: "services" },
  { icon: Users, label: "My Team", path: "/provider/my-team", permission: "myTeam" },
  { icon: Building2, label: "Our Clients", path: "/provider/our-clients", permission: "ourClients" },
  { icon: User, label: "My Account", path: "/provider/profile", permission: "account" },
];

export const routePermissionForPath = (pathname: string): StaffPermissionKey | null => {
  if (pathname === "/provider" || pathname === "/provider/") return "home";
  if (pathname.startsWith("/provider/leads") || pathname.startsWith("/provider/proposal")) return "leads";
  if (pathname.startsWith("/provider/projects") || pathname.startsWith("/provider/project")) return "projects";
  if (pathname.startsWith("/provider/chat")) return "chat";
  if (pathname.startsWith("/provider/ads-offers")) return "adsOffers";
  if (pathname.startsWith("/provider/services")) return "services";
  if (pathname.startsWith("/provider/my-team")) return "myTeam";
  if (pathname.startsWith("/provider/our-clients")) return "ourClients";
  // My Account + password change are always available for every staff login.
  if (pathname.startsWith("/provider/profile")) return null;
  if (pathname.startsWith("/provider/settings")) return "settings";
  if (pathname.startsWith("/provider/notifications")) return "home";
  if (pathname.startsWith("/provider/help") || pathname.startsWith("/provider/privacy")) return "account";
  return null;
};
