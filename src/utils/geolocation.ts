import { formatCityState } from "../data/indianCities";

export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

export interface ResolvedLocation {
  label: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
}

const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 15_000,
  maximumAge: 5 * 60 * 1000,
};

export const requestDeviceLocation = (): Promise<GeoCoordinates> =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported on this device"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error("Location permission denied"));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error("Location unavailable"));
            break;
          case error.TIMEOUT:
            reject(new Error("Location request timed out"));
            break;
          default:
            reject(new Error("Could not detect location"));
        }
      },
      GEOLOCATION_OPTIONS,
    );
  });

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  state?: string;
  state_district?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
  display_name?: string;
}

/** Reverse-geocode coordinates to a city label (OpenStreetMap Nominatim). */
export const reverseGeocode = async (coords: GeoCoordinates): Promise<ResolvedLocation> => {
  const params = new URLSearchParams({
    lat: String(coords.latitude),
    lon: String(coords.longitude),
    format: "json",
    addressdetails: "1",
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error("Could not resolve your location");
  }

  const data = (await response.json()) as NominatimResponse;
  const address = data.address ?? {};
  const city = address.city ?? address.town ?? address.village ?? address.state_district ?? "";
  const state = address.state ?? "";

  if (!city && !state) {
    throw new Error("Could not determine your city from GPS");
  }

  const label = formatCityState(city, state);

  return {
    label,
    city,
    state,
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
};

export const detectLocationFromDevice = async (): Promise<ResolvedLocation> => {
  const coords = await requestDeviceLocation();
  return reverseGeocode(coords);
};
