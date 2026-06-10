/**
 * Global authentication context.
 *
 * Phone OTP via Firebase → backend session (access + refresh tokens).
 * User profile data lives in PostgreSQL and is never deleted on logout.
 */
import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { signOut, type User as FirebaseUser } from "firebase/auth";
import { auth, persistenceReady } from "../firebase/config";
import { sendOtp, verifyOtp as verifyOtpService } from "../services/authService";
import { fetchCurrentUser, registerUserAccount } from "../services/userApiService";
import { adminLoginWithPassword } from "../services/adminAuthService";
import { setPendingAdminPassword } from "../services/adminSessionFlags";
import {
  createAppSession,
  refreshAppSession,
  revokeAppSession,
} from "../services/sessionService";
import {
  clearManualLogoutFlag,
  isRefreshTokenValid,
  markManualLogout,
} from "../services/tokenStorage";
import {
  createDevAppUser,
  createDevFirebaseUser,
  DEV_SKIP_AUTH,
  getDevRole,
  setDevRole,
} from "../config/devAuth";
import type { AppUser, UserRole } from "../types/user";
import { toE164 } from "../utils/phone";

export interface AuthContextValue {
  currentUser: AppUser | null;
  firebaseUser: FirebaseUser | null;
  role: UserRole | null;
  loading: boolean;
  isAuthenticated: boolean;
  devAuthEnabled: boolean;
  login: (rawPhone: string) => Promise<void>;
  verifyOTP: (code: string) => Promise<AppUser | null>;
  verifyPhoneOtp: (code: string) => Promise<void>;
  completeRoleSelection: (role: UserRole, name?: string) => Promise<AppUser>;
  finalizeAuthSession: () => Promise<AppUser>;
  finalizeAdminAuthSession: (password: string) => Promise<AppUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  switchDevRole?: (role: UserRole) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const pendingPhoneRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (): Promise<AppUser | null> => {
    try {
      return await fetchCurrentUser();
    } catch (error) {
      console.error("[auth] Failed to load user from API", error);
      return null;
    }
  }, []);

  useEffect(() => {
    if (DEV_SKIP_AUTH) {
      const role = getDevRole();
      setFirebaseUser(createDevFirebaseUser(role));
      setCurrentUser(createDevAppUser(role));
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      await persistenceReady;
      if (cancelled) return;

      if (isRefreshTokenValid()) {
        clearManualLogoutFlag();
        const session = await refreshAppSession();
        if (session && !cancelled) {
          const profile = await loadProfile();
          setCurrentUser(profile);
          setFirebaseUser(null);
          setLoading(false);
          return;
        }
      }

      setFirebaseUser(auth.currentUser);
      if (auth.currentUser) {
        const profile = await loadProfile();
        if (!cancelled) setCurrentUser(profile);
      }

      if (!cancelled) setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [loadProfile]);

  const login = useCallback(async (rawPhone: string) => {
    const phoneE164 = toE164(rawPhone);
    pendingPhoneRef.current = phoneE164;
    await sendOtp(phoneE164);
  }, []);

  const verifyOTP = useCallback(
    async (code: string): Promise<AppUser | null> => {
      try {
        const fbUser = await verifyOtpService(code);
        setFirebaseUser(fbUser);
        return await loadProfile();
      } catch (error) {
        if (auth.currentUser) {
          await signOut(auth).catch(() => undefined);
        }
        setFirebaseUser(null);
        if (!isRefreshTokenValid()) {
          setCurrentUser(null);
        }
        throw error;
      }
    },
    [loadProfile],
  );

  /** Verify OTP only — used for admin login before password step. */
  const verifyPhoneOtp = useCallback(async (code: string): Promise<void> => {
    try {
      const fbUser = await verifyOtpService(code);
      setFirebaseUser(fbUser);
    } catch (error) {
      if (auth.currentUser) {
        await signOut(auth).catch(() => undefined);
      }
      setFirebaseUser(null);
      if (!isRefreshTokenValid()) {
        setCurrentUser(null);
      }
      throw error;
    }
  }, []);

  const completeRoleSelection = useCallback(
    async (selectedRole: UserRole, name?: string): Promise<AppUser> => {
      const fbUser = auth.currentUser;
      if (!fbUser) {
        throw new Error("You must verify your phone number before signing up.");
      }

      const phone = pendingPhoneRef.current ?? fbUser.phoneNumber ?? "";
      const created = await registerUserAccount({
        uid: fbUser.uid,
        phone,
        role: selectedRole,
        name,
      });
      setCurrentUser(created);
      return created;
    },
    [],
  );

  /** Create backend session tokens after OTP + optional registration. */
  const finalizeAuthSession = useCallback(async (): Promise<AppUser> => {
    await createAppSession();
    const profile = await loadProfile();
    if (!profile) {
      throw new Error("Could not load your account.");
    }
    await signOut(auth).catch(() => undefined);
    setFirebaseUser(null);
    setCurrentUser(profile);
    clearManualLogoutFlag();
    return profile;
  }, [loadProfile]);

  /** Admin login — OTP verified, password checked, provider session created. */
  const finalizeAdminAuthSession = useCallback(async (password: string): Promise<AppUser> => {
    const profile = await adminLoginWithPassword(password);
    await signOut(auth).catch(() => undefined);
    setFirebaseUser(null);
    setCurrentUser(profile);
    clearManualLogoutFlag();
    return profile;
  }, []);

  const switchDevRole = useCallback((nextRole: UserRole) => {
    if (!DEV_SKIP_AUTH) return;
    setDevRole(nextRole);
    setFirebaseUser(createDevFirebaseUser(nextRole));
    setCurrentUser(createDevAppUser(nextRole));
  }, []);

  const logout = useCallback(async () => {
    if (DEV_SKIP_AUTH) {
      switchDevRole("business_owner");
      return;
    }
    markManualLogout();
    await revokeAppSession();
    await signOut(auth).catch(() => undefined);
    pendingPhoneRef.current = null;
    setPendingAdminPassword(false);
    setCurrentUser(null);
    setFirebaseUser(null);
  }, [switchDevRole]);

  const refreshUser = useCallback(async () => {
    if (DEV_SKIP_AUTH) {
      setCurrentUser(createDevAppUser(getDevRole()));
      return;
    }
    const profile = await loadProfile();
    setCurrentUser(profile);
  }, [loadProfile]);

  const isAuthenticated = DEV_SKIP_AUTH
    ? Boolean(currentUser)
    : Boolean(currentUser && (isRefreshTokenValid() || auth.currentUser));

  const value = useMemo<AuthContextValue>(
    () => ({
      currentUser,
      firebaseUser,
      role: currentUser?.role ?? null,
      loading,
      isAuthenticated,
      devAuthEnabled: DEV_SKIP_AUTH,
      login,
      verifyOTP,
      verifyPhoneOtp,
      completeRoleSelection,
      finalizeAuthSession,
      finalizeAdminAuthSession,
      logout,
      refreshUser,
      switchDevRole: DEV_SKIP_AUTH ? switchDevRole : undefined,
    }),
    [
      currentUser,
      firebaseUser,
      loading,
      isAuthenticated,
      login,
      verifyOTP,
      verifyPhoneOtp,
      completeRoleSelection,
      finalizeAuthSession,
      finalizeAdminAuthSession,
      logout,
      refreshUser,
      switchDevRole,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
