/**
 * Special-case guard for `/role-selection`.
 *
 * The role-selection screen is only reachable in one state: the user has
 * verified their phone (so `firebaseUser` is set) but doesn't yet have a
 * Firestore document (so `currentUser` is null). Any other state should
 * bounce the user somewhere sensible.
 */
import { Navigate, Outlet } from "react-router";
import { dashboardPathForRole } from "../types/user";
import { useAuth } from "../hooks/useAuth";
import AuthLoading from "./AuthLoading";
import { hasPendingAdminPassword } from "../services/adminSessionFlags";

export default function RoleSelectionRoute() {
  const { firebaseUser, currentUser, loading } = useAuth();

  if (loading) return <AuthLoading />;

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (hasPendingAdminPassword()) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser) {
    return <Navigate to={dashboardPathForRole(currentUser.role)} replace />;
  }

  return <Outlet />;
}
