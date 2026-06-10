import type { User as FirebaseUser } from "firebase/auth";
import type { AppUser, UserRole } from "../types/user";

/** Local dev only — set VITE_DEV_SKIP_AUTH=true in `.env` to bypass phone OTP login. */
export const DEV_SKIP_AUTH =
  import.meta.env.DEV && import.meta.env.VITE_DEV_SKIP_AUTH === "true";

export const DEV_BEARER_TOKEN = "dev-local";
export const DEV_BUSINESS_UID = "dev-business-owner";
export const DEV_PROVIDER_UID = "dev-provider-user";

const DEV_ROLE_KEY = "lasanmart_dev_role";

export const getDevRole = (): UserRole => {
  const stored = localStorage.getItem(DEV_ROLE_KEY);
  if (stored === "provider" || stored === "business_owner") return stored;
  return "business_owner";
};

export const setDevRole = (role: UserRole): void => {
  localStorage.setItem(DEV_ROLE_KEY, role);
};

export const getDevUid = (role: UserRole): string =>
  role === "business_owner" ? DEV_BUSINESS_UID : DEV_PROVIDER_UID;

export const createDevAppUser = (role: UserRole): AppUser => ({
  uid: getDevUid(role),
  phone: role === "business_owner" ? "+919809999558" : "+919876543210",
  role,
  name: role === "business_owner" ? "Anil" : "LaSan Mart Admin",
  createdAt: new Date(),
  updatedAt: new Date(),
});

export const createDevFirebaseUser = (role: UserRole): FirebaseUser =>
  ({
    uid: getDevUid(role),
    phoneNumber: role === "business_owner" ? "+919809999558" : "+919876543210",
  }) as FirebaseUser;
