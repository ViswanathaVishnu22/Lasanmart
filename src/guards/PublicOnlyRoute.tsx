/**
 * Inverse of `ProtectedRoute`: only render the child for users who are NOT
 * fully signed in. Used on `/login` so an already-authenticated user who taps
 * a stale bookmark gets sent straight to their dashboard instead of seeing
 * the login screen again.
 */
import { Navigate, Outlet } from "react-router";
import { dashboardPathForRole } from "../types/user";
import { useAuth } from "../hooks/useAuth";
import AuthLoading from "./AuthLoading";

export default function PublicOnlyRoute() {
  const { currentUser, loading, isAuthenticated } = useAuth();

  if (loading) return <AuthLoading />;

  if (isAuthenticated && currentUser && !currentUser.mustChangePassword) {
    return <Navigate to={dashboardPathForRole(currentUser.role)} replace />;
  }

  return <Outlet />;
}
