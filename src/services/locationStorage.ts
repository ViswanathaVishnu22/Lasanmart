export type LocationSource = "gps" | "manual";

export interface PreferredLocation {
  label: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  source: LocationSource;
  updatedAt: string;
}

export interface SaveLocationInput {
  label: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  source: LocationSource;
}

const STORAGE_PREFIX = "lasanmart_location_";

const storageKey = (uid: string) => `${STORAGE_PREFIX}${uid}`;

export const readCachedLocation = (uid: string): PreferredLocation | null => {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return null;
    return JSON.parse(raw) as PreferredLocation;
  } catch {
    return null;
  }
};

export const writeCachedLocation = (uid: string, location: PreferredLocation): void => {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(location));
  } catch {
    // Ignore quota / private mode errors
  }
};

export const clearCachedLocation = (uid: string): void => {
  try {
    localStorage.removeItem(storageKey(uid));
  } catch {
    // ignore
  }
};
