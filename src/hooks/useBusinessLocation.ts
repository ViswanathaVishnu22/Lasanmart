import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ApiError, type PreferredLocation, type SaveLocationBody } from "../lib/apiClient";
import { parseCityState } from "../data/indianCities";
import { detectLocationFromDevice } from "../utils/geolocation";
import { readCachedLocation, writeCachedLocation } from "../services/locationStorage";
import { useAuth } from "./useAuth";

const toSerializable = (location: PreferredLocation): PreferredLocation => ({
  ...location,
  updatedAt:
    typeof location.updatedAt === "string"
      ? location.updatedAt
      : new Date(location.updatedAt).toISOString(),
});

const buildLocation = (payload: SaveLocationBody): PreferredLocation => ({
  label: payload.label,
  city: payload.city,
  state: payload.state,
  latitude: payload.latitude,
  longitude: payload.longitude,
  source: payload.source,
  updatedAt: new Date().toISOString(),
});

export const useBusinessLocation = () => {
  const { firebaseUser } = useAuth();
  const uid = firebaseUser?.uid ?? "";

  const [location, setLocation] = useState<PreferredLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);

  const persistLocation = useCallback(
    async (payload: SaveLocationBody): Promise<{ location: PreferredLocation; synced: boolean }> => {
      const fallback = buildLocation(payload);

      try {
        const saved = await api.saveLocation(payload);
        const normalized = toSerializable(saved.location);
        setLocation(normalized);
        if (uid) writeCachedLocation(uid, normalized);
        return { location: normalized, synced: true };
      } catch (error) {
        setLocation(fallback);
        if (uid) writeCachedLocation(uid, fallback);

        if (error instanceof ApiError && error.status === 401) {
          throw error;
        }

        return { location: fallback, synced: false };
      }
    },
    [uid],
  );

  const loadLocation = useCallback(async () => {
    if (!uid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { location: saved } = await api.getLocation();
      if (saved) {
        const normalized = toSerializable(saved);
        setLocation(normalized);
        writeCachedLocation(uid, normalized);
        setShowPermissionPrompt(false);
        return;
      }
    } catch {
      const cached = readCachedLocation(uid);
      if (cached) {
        setLocation(cached);
        setShowPermissionPrompt(false);
        return;
      }
    } finally {
      setLoading(false);
    }

    setShowPermissionPrompt(true);
  }, [uid]);

  useEffect(() => {
    void loadLocation();
  }, [loadLocation]);

  const detectAndSaveLocation = useCallback(async () => {
    setDetecting(true);
    try {
      const resolved = await detectLocationFromDevice();
      const { synced } = await persistLocation({
        label: resolved.label,
        city: resolved.city,
        state: resolved.state,
        latitude: resolved.latitude,
        longitude: resolved.longitude,
        source: "gps",
      });
      setShowPermissionPrompt(false);
      setShowLocationModal(false);
      toast.success(synced ? "Location updated" : "Location saved on this device");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not detect location";
      toast.error(message);
      setShowLocationModal(true);
    } finally {
      setDetecting(false);
    }
  }, [persistLocation]);

  const saveManualLocation = useCallback(
    async (label: string) => {
      const trimmed = label.trim();
      if (!trimmed) return;

      const { city, state } = parseCityState(trimmed);
      setDetecting(true);
      try {
        const { synced } = await persistLocation({
          label: trimmed,
          city,
          state,
          source: "manual",
        });
        setShowPermissionPrompt(false);
        setShowLocationModal(false);
        toast.success(synced ? "Location saved" : "Location saved on this device");
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not save location";
        toast.error(message);
      } finally {
        setDetecting(false);
      }
    },
    [persistLocation],
  );

  const openLocationPicker = useCallback(() => {
    setShowLocationModal(true);
  }, []);

  const dismissPermissionPrompt = useCallback(() => {
    setShowPermissionPrompt(false);
    setShowLocationModal(true);
  }, []);

  const displayLabel = loading
    ? "Loading location..."
    : detecting
      ? "Detecting location..."
      : location?.label ?? "Set your location";

  return {
    location,
    displayLabel,
    loading,
    detecting,
    showPermissionPrompt,
    showLocationModal,
    setShowLocationModal,
    setShowPermissionPrompt,
    detectAndSaveLocation,
    saveManualLocation,
    openLocationPicker,
    dismissPermissionPrompt,
  };
};
