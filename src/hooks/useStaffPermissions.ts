import { useMemo } from "react";
import { useAuth } from "./useAuth";
import {
  PROVIDER_SIDE_MENU_ITEMS,
  routePermissionForPath,
  type ProviderMenuItem,
} from "../config/providerMenuItems";
import type { StaffPermissionKey, StaffPermissions } from "../types/staffPermissions";

export const useStaffPermissions = () => {
  const { currentUser } = useAuth();
  const permissions = currentUser?.permissions ?? null;
  const mustChangePassword = Boolean(currentUser?.mustChangePassword);

  const hasPermission = (key: StaffPermissionKey): boolean => {
    if (permissions === null || permissions === undefined) return true;
    return Boolean(permissions[key]);
  };

  const filteredMenuItems: ProviderMenuItem[] = useMemo(() => {
    const items = PROVIDER_SIDE_MENU_ITEMS.filter((item) => {
      if (item.path === "/provider/profile") return true;
      return item.permission ? hasPermission(item.permission) : true;
    });
    const hasAccount = items.some((item) => item.path === "/provider/profile");
    if (!hasAccount) {
      const accountItem = PROVIDER_SIDE_MENU_ITEMS.find((item) => item.path === "/provider/profile");
      if (accountItem) items.push(accountItem);
    }
    return items;
  }, [permissions]);

  const canAccessPath = (pathname: string): boolean => {
    if (mustChangePassword) {
      return pathname === "/login";
    }
    const key = routePermissionForPath(pathname);
    if (!key) return true;
    return hasPermission(key);
  };

  const firstAllowedPath = useMemo((): string => {
    if (mustChangePassword) return "/login";
    const home = filteredMenuItems.find((i) => i.path === "/provider");
    if (home) return "/provider";
    return filteredMenuItems[0]?.path ?? "/provider";
  }, [filteredMenuItems, mustChangePassword]);

  return {
    permissions: permissions as StaffPermissions | null,
    mustChangePassword,
    hasPermission,
    filteredMenuItems,
    canAccessPath,
    firstAllowedPath,
    isFullAccess: permissions === null || permissions === undefined,
  };
};
