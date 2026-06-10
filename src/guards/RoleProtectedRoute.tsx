/**
 * Composable role-based gate. Use *inside* `<ProtectedRoute>` so we can assume
 * `currentUser` is already non-null by the time this renders.
 *
 * If the signed-in user's role isn't allowed, we send them to *their own*
 * dashboard instead of a generic 403 page — this is the expected behavior
 * when a business owner accidentally lands on `/provider/*` or vice versa.
 */
import { Navigate, Outlet } from "react-router";
import { dashboardPathForRole, type UserRole } from "../types/user";
import { useAuth } from "../hooks/useAuth";
import AuthLoading from "./AuthLoading";

interface RoleProtectedRouteProps {
  allowedRoles: ReadonlyArray<UserRole>;
}

export default function RoleProtectedRoute({ allowedRoles }: RoleProtectedRouteProps) {
  const { currentUser, loading } = useAuth();

  if (loading) return <AuthLoading />;

  // ProtectedRoute should already have redirected if currentUser is null, but
  // belt-and-suspenders: bounce to login rather than crashing.
  if (!currentUser) return <Navigate to="/login" replace />;

  if (!allowedRoles.includes(currentUser.role)) {
    return <Navigate to={dashboardPathForRole(currentUser.role)} replace />;
  }

  return <Outlet />;
}
