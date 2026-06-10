import { apiFetch, ApiError } from "../lib/apiClient";
import type { AppUser, CreateAppUserInput, UserRole } from "../types/user";
import type { StaffPermissions } from "../types/staffPermissions";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

interface ApiUser {
  uid: string;
  phone: string;
  role: UserRole;
  name: string;
  createdAt: string;
  updatedAt: string;
}

const toAppUser = (user: ApiUser): AppUser => ({
  uid: user.uid,
  phone: user.phone,
  role: user.role,
  name: user.name,
  createdAt: new Date(user.createdAt),
  updatedAt: new Date(user.updatedAt),
});

/** Returns null when user has not completed role selection yet. */
export const fetchCurrentUser = async (): Promise<AppUser | null> => {
  try {
    const data = await apiFetch<{
      user: ApiUser;
      canChangeAdminPassword?: boolean;
      mustChangePassword?: boolean;
      permissions?: StaffPermissions | null;
    }>("/users/me");
    const user = toAppUser(data.user);
    user.canChangeAdminPassword = Boolean(data.canChangeAdminPassword);
    user.mustChangePassword = Boolean(data.mustChangePassword);
    user.permissions = data.permissions ?? null;
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
};

export const registerUserAccount = async (input: CreateAppUserInput): Promise<AppUser> => {
  const { user } = await apiFetch<{ user: ApiUser }>("/users/register", {
    method: "POST",
    body: JSON.stringify({
      phone: input.phone,
      role: input.role,
      name: input.name,
    }),
  });
  return toAppUser(user);
};

/** Public pre-OTP check — no auth token required. */
export const checkPhoneRegistered = async (
  phone: string,
): Promise<{ exists: boolean; role: UserRole | null }> => {
  const response = await fetch(
    `${API_BASE}/users/check-phone?phone=${encodeURIComponent(phone)}`,
  );
  const data: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Could not verify phone number";
    throw new ApiError(response.status, message);
  }

  const payload = data as { exists?: boolean; role?: UserRole | null };
  return {
    exists: Boolean(payload.exists),
    role: payload.role ?? null,
  };
};
