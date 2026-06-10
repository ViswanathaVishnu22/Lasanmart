import { useEffect } from "react";
import { useLocation } from "react-router";
import { refreshAppSession } from "../services/sessionService";
import { isRefreshTokenValid } from "../services/tokenStorage";
import { useAuth } from "../hooks/useAuth";

/** Keeps the 7-day refresh session alive while the user uses the app. */
export default function SessionActivityTracker() {
  const location = useLocation();
  const { currentUser } = useAuth();

  useEffect(() => {
    if (!currentUser || !isRefreshTokenValid()) return;
    void refreshAppSession();
  }, [location.pathname, currentUser]);

  return null;
}
