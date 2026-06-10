/**
 * Gate any subtree behind "user is signed in AND has completed role selection".
 *
 * Three outcomes:
 *   - still loading the initial auth state  → render a spinner
 *   - signed out                              → redirect to `/login`
 *   - signed in but no Firestore user doc    → redirect to `/role-selection`
 *   - otherwise                               → render children
 */
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../hooks/useAuth";
import AuthLoading from "./AuthLoading";
import SessionActivityTracker from "../components/SessionActivityTracker";
import { isRefreshTokenValid } from "../services/tokenStorage";
import { hasPendingAdminPassword } from "../services/adminSessionFlags";

export default function ProtectedRoute() {
  const { firebaseUser, currentUser, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoading />;

  const hasSession = isAuthenticated || isRefreshTokenValid();

  if (!hasSession && !firebaseUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!currentUser && firebaseUser) {
    if (hasPendingAdminPassword()) {
      return <Navigate to="/login" replace />;
    }
    return <Navigate to="/signup" replace />;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <SessionActivityTracker />
      <Outlet />
    </>
  );
}
