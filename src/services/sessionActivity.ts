const LAST_ACTIVITY_KEY = "lasanmart_last_activity";

/** Stay signed in for up to 7 days without opening the app. */
export const SESSION_MAX_INACTIVE_MS = 7 * 24 * 60 * 60 * 1000;

export const touchSessionActivity = (): void => {
  try {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
};

export const clearSessionActivity = (): void => {
  try {
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // ignore
  }
};

export const getLastActivity = (): number | null => {
  try {
    const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

/** True when the user has not opened the app for more than a week. */
export const isSessionInactiveExpired = (): boolean => {
  const last = getLastActivity();
  if (last === null) return false;
  return Date.now() - last > SESSION_MAX_INACTIVE_MS;
};
