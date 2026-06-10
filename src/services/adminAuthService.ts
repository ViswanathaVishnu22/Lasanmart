import { auth } from "../firebase/config";
import { ApiError } from "../lib/ApiError";
import { apiFetch } from "../lib/apiClient";
import { getOrCreateDeviceId, storeSession } from "./tokenStorage";
import { setPendingAdminPassword } from "./adminSessionFlags";
import type { AppUser } from "../types/user";
import type { StaffPermissions } from "../types/staffPermissions";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export type LoginNextStep = "admin_password" | "complete_session";

interface AdminLoginResponse {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: string;
  sessionId: string;
  mustChangePassword?: boolean;
  permissions?: StaffPermissions | null;
  user: {
    uid: string;
    phone: string;
    role: string;
    name: string;
    createdAt: string;
    updatedAt: string;
  };
}

const toAppUser = (
  user: AdminLoginResponse["user"],
  extras?: { mustChangePassword?: boolean; permissions?: StaffPermissions | null },
): AppUser => ({
  uid: user.uid,
  phone: user.phone,
  role: user.role as AppUser["role"],
  name: user.name,
  createdAt: new Date(user.createdAt),
  updatedAt: new Date(user.updatedAt),
  canChangeAdminPassword: true,
  mustChangePassword: Boolean(extras?.mustChangePassword),
  permissions: extras?.permissions ?? null,
});

/** After OTP — server decides if password step is required (no public admin leak). */
export const fetchLoginNextStep = async (): Promise<LoginNextStep> => {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new ApiError(401, "Please verify OTP first");
  }

  const firebaseToken = await fbUser.getIdToken();
  const response = await fetch(`${API_BASE}/auth/login/next-step`, {
    headers: { Authorization: `Bearer ${firebaseToken}` },
  });

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Could not continue login";
    throw new ApiError(response.status, message);
  }

  const nextStep = (data as { nextStep?: LoginNextStep }).nextStep ?? "complete_session";
  setPendingAdminPassword(nextStep === "admin_password");
  return nextStep;
};

/** Admin login after OTP — verifies password and creates session. */
export const adminLoginWithPassword = async (password: string): Promise<AppUser> => {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new ApiError(401, "Please verify OTP first");
  }

  const firebaseToken = await fbUser.getIdToken();
  const deviceId = getOrCreateDeviceId();

  const response = await fetch(`${API_BASE}/auth/admin/login`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      password,
      deviceId,
      deviceLabel: navigator.userAgent.slice(0, 120) || "Web browser",
    }),
  });

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Login failed";
    throw new ApiError(response.status, message);
  }

  const payload = data as AdminLoginResponse;
  storeSession({
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    refreshExpiresAt: payload.refreshExpiresAt,
    sessionId: payload.sessionId,
  });
  setPendingAdminPassword(false);

  return toAppUser(payload.user, {
    mustChangePassword: payload.mustChangePassword,
    permissions: payload.permissions,
  });
};

/** First staff login — set new password using the active API session (no OTP). */
export const completeInitialPasswordSetup = async (newPassword: string): Promise<void> => {
  await apiFetch<{ success: boolean }>("/auth/admin/complete-password-setup", {
    method: "POST",
    body: JSON.stringify({ newPassword }),
  });
};

/** Change admin password — call after OTP verification (Firebase session active). */
export const changeAdminPassword = async (
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new ApiError(401, "Please verify OTP before changing password");
  }

  const firebaseToken = await fbUser.getIdToken();
  const response = await fetch(`${API_BASE}/auth/admin/change-password`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Could not change password";
    throw new ApiError(response.status, message);
  }
};
