import { Navigate, Outlet, useLocation } from "react-router";
import { useStaffPermissions } from "../hooks/useStaffPermissions";
import { routePermissionForPath } from "../config/providerMenuItems";

/** Redirect staff without permission or with mandatory password change. */
export default function StaffPermissionRoute() {
  const location = useLocation();
  const { mustChangePassword, hasPermission, firstAllowedPath } = useStaffPermissions();

  if (mustChangePassword) {
    return <Navigate to="/login" replace />;
  }

  const perm = routePermissionForPath(location.pathname);
  if (perm && !hasPermission(perm)) {
    return <Navigate to={firstAllowedPath} replace />;
  }

  return <Outlet />;
}
