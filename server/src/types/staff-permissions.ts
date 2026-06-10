export interface StaffPermissions {
  home: boolean;
  leads: boolean;
  projects: boolean;
  chat: boolean;
  adsOffers: boolean;
  services: boolean;
  settings: boolean;
  account: boolean;
  myTeam: boolean;
  ourClients: boolean;
}

export const FULL_STAFF_PERMISSIONS: StaffPermissions = {
  home: true,
  leads: true,
  projects: true,
  chat: true,
  adsOffers: true,
  services: true,
  settings: true,
  account: true,
  myTeam: true,
  ourClients: true,
};

export const DEFAULT_NEW_STAFF_PERMISSIONS: StaffPermissions = {
  home: true,
  leads: false,
  projects: false,
  chat: false,
  adsOffers: false,
  services: false,
  settings: false,
  account: true,
  myTeam: false,
  ourClients: false,
};

export const normalizeStaffPermissions = (raw: unknown): StaffPermissions => {
  const base = { ...DEFAULT_NEW_STAFF_PERMISSIONS };
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(base) as (keyof StaffPermissions)[]) {
    if (typeof obj[key] === "boolean") base[key] = obj[key];
  }
  base.home = true;
  base.account = true;
  return base;
};

export type StaffPermissionKey = keyof StaffPermissions;
