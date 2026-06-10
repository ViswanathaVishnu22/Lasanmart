import { auth } from "../firebase/config";
import { ApiError } from "../lib/ApiError";
import {
  clearSession,
  getOrCreateDeviceId,
  getRefreshToken,
  isRefreshTokenValid,
  storeSession,
  type StoredSession,
} from "./tokenStorage";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export interface SessionResponse {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
  refreshExpiresAt: string;
  sessionId: string;
  userUid: string;
  user?: {
    uid: string;
    phone: string;
    role: string;
    name: string;
  };
}

const publicFetch = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : response.statusText;
    throw new ApiError(response.status, message);
  }
  return data as T;
};

export const preSendOtp = async (phone: string): Promise<void> => {
  await publicFetch("/auth/otp/pre-send", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
};

export const recordOtpVerifyFailed = async (phone: string): Promise<void> => {
  try {
    await publicFetch("/auth/otp/verify-failed", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
  } catch {
    // non-blocking
  }
};

/** Mint access + refresh tokens after Firebase OTP success. */
export const createAppSession = async (): Promise<SessionResponse> => {
  const fbUser = auth.currentUser;
  if (!fbUser) throw new ApiError(401, "Phone verification required");

  const firebaseToken = await fbUser.getIdToken();
  const deviceId = getOrCreateDeviceId();

  const response = await fetch(`${API_BASE}/auth/session`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      deviceId,
      deviceLabel: navigator.userAgent.slice(0, 120) || "Web browser",
    }),
  });

  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Could not create session";
    throw new ApiError(response.status, message);
  }

  const session = data as SessionResponse;
  storeSession({
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    refreshExpiresAt: session.refreshExpiresAt,
    sessionId: session.sessionId,
  });
  return session;
};

export const refreshAppSession = async (): Promise<SessionResponse | null> => {
  if (!isRefreshTokenValid()) {
    clearSession();
    return null;
  }

  const refreshToken = getRefreshToken();
  const deviceId = getOrCreateDeviceId();
  if (!refreshToken) return null;

  try {
    const session = await publicFetch<SessionResponse>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken, deviceId }),
    });

    storeSession({
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      refreshExpiresAt: session.refreshExpiresAt,
      sessionId: session.sessionId,
    });
    return session;
  } catch {
    clearSession();
    return null;
  }
};

export const revokeAppSession = async (): Promise<void> => {
  const refreshToken = getRefreshToken();
  const deviceId = getOrCreateDeviceId();

  if (refreshToken) {
    try {
      await publicFetch("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken, deviceId }),
      });
    } catch {
      // still clear locally
    }
  }

  clearSession();
};

export const getOtpConfig = async () =>
  publicFetch<{
    otpValidityMinutes: number;
    maxSendsPerHour: number;
    maxVerifyFailuresPerWindow: number;
    verifyWindowMinutes: number;
    refreshTokenTtlDays: number;
  }>("/auth/otp/config");

export const toStoredSession = (s: SessionResponse): StoredSession => ({
  accessToken: s.accessToken,
  refreshToken: s.refreshToken,
  refreshExpiresAt: s.refreshExpiresAt,
  sessionId: s.sessionId,
});
