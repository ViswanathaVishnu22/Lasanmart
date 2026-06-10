import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth";
import { getUserProfile } from "../services/profileService";
import {
  BUSINESS_PROFILE_SETUP_PATH,
  isBusinessProfileComplete,
} from "../utils/businessProfileCompletion";
import AuthLoading from "./AuthLoading";

/**
 * Business owners must complete required profile fields before accessing the app.
 * The setup route itself is outside this guard.
 */
export default function BusinessProfileCompleteRoute() {
  const { currentUser, firebaseUser } = useAuth();
  const [checking, setChecking] = useState(true);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    if (!firebaseUser || currentUser?.role !== "business_owner") {
      setChecking(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const profile = await getUserProfile(firebaseUser.uid);
        if (!cancelled) setComplete(isBusinessProfileComplete(profile));
      } catch {
        if (!cancelled) setComplete(false);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firebaseUser, currentUser?.role, currentUser?.uid]);

  if (currentUser?.role !== "business_owner") {
    return <Outlet />;
  }

  if (checking) return <AuthLoading />;

  if (!complete) {
    return <Navigate to={BUSINESS_PROFILE_SETUP_PATH} replace />;
  }

  return <Outlet />;
}
