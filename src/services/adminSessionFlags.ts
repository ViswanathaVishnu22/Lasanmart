const PENDING_ADMIN_PASSWORD_KEY = "lasanmart_pending_admin_password";

export const setPendingAdminPassword = (pending: boolean): void => {
  if (pending) {
    sessionStorage.setItem(PENDING_ADMIN_PASSWORD_KEY, "1");
  } else {
    sessionStorage.removeItem(PENDING_ADMIN_PASSWORD_KEY);
  }
};

export const hasPendingAdminPassword = (): boolean =>
  sessionStorage.getItem(PENDING_ADMIN_PASSWORD_KEY) === "1";
