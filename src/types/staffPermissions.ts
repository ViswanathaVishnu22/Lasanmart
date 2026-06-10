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

export type StaffPermissionKey = keyof StaffPermissions;

export const DEFAULT_STAFF_PERMISSIONS: StaffPermissions = {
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
