const ACCESS_KEY = "lasanmart_access_token";
const REFRESH_KEY = "lasanmart_refresh_token";
const REFRESH_EXP_KEY = "lasanmart_refresh_expires_at";
const DEVICE_KEY = "lasanmart_device_id";
const MANUAL_LOGOUT_KEY = "lasanmart_manual_logout";

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: string;
  sessionId?: string;
}

const safeGet = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSet = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
};

const safeRemove = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
};

export const getOrCreateDeviceId = (): string => {
  const existing = safeGet(DEVICE_KEY);
  if (existing) return existing;
  const id =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  safeSet(DEVICE_KEY, id);
  return id;
};

export const storeSession = (session: StoredSession): void => {
  safeSet(ACCESS_KEY, session.accessToken);
  safeSet(REFRESH_KEY, session.refreshToken);
  safeSet(REFRESH_EXP_KEY, session.refreshExpiresAt);
  safeRemove(MANUAL_LOGOUT_KEY);
};

export const clearSession = (): void => {
  safeRemove(ACCESS_KEY);
  safeRemove(REFRESH_KEY);
  safeRemove(REFRESH_EXP_KEY);
};

export const markManualLogout = (): void => {
  safeSet(MANUAL_LOGOUT_KEY, "1");
  clearSession();
};

export const wasManualLogout = (): boolean => safeGet(MANUAL_LOGOUT_KEY) === "1";

export const clearManualLogoutFlag = (): void => safeRemove(MANUAL_LOGOUT_KEY);

export const getAccessToken = (): string | null => safeGet(ACCESS_KEY);

export const getRefreshToken = (): string | null => safeGet(REFRESH_KEY);

export const getRefreshExpiresAt = (): string | null => safeGet(REFRESH_EXP_KEY);

export const isRefreshTokenValid = (): boolean => {
  if (wasManualLogout()) return false;
  const exp = getRefreshExpiresAt();
  const refresh = getRefreshToken();
  if (!exp || !refresh) return false;
  return new Date(exp).getTime() > Date.now();
};

export const setAccessToken = (token: string): void => {
  safeSet(ACCESS_KEY, token);
};
