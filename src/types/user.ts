/**
 * Domain user model that the rest of the app reads from `AuthContext`.
 */
import type { StaffPermissions } from "./staffPermissions";

export type UserRole = "business_owner" | "provider" | "admin" | "team_member";

/**
 * Roles allowed to access the `/business/*` route tree.
 */
export const BUSINESS_ROLES: ReadonlyArray<UserRole> = ["business_owner"] as const;

/**
 * Roles allowed to access the `/provider/*` route tree.
 * Admins and team members operate on the provider side.
 */
export const PROVIDER_ROLES: ReadonlyArray<UserRole> = ["provider", "admin", "team_member"] as const;

export interface AppUser {
  uid: string;
  phone: string;
  role: UserRole;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  /** null = full access (main admin). */
  permissions?: StaffPermissions | null;
  mustChangePassword?: boolean;
  /** Staff / admin accounts can change password from profile. */
  canChangeAdminPassword?: boolean;
}

/**
 * Shape used when creating a brand-new user document from the role-selection
 * screen. Only the fields the caller can actually supply at first login.
 */
export interface CreateAppUserInput {
  uid: string;
  phone: string;
  role: UserRole;
  name?: string;
}

/**
 * Lands the user on the right dashboard for their role.
 * Centralized so route protection and post-login redirects stay in sync.
 */
export const dashboardPathForRole = (role: UserRole): string => {
  switch (role) {
    case "business_owner":
      return "/business";
    case "provider":
    case "admin":
    case "team_member":
      return "/provider";
    default: {
      const _exhaustive: never = role;
      void _exhaustive;
      return "/login";
    }
  }
};
