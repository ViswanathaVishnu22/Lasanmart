import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/apiClient";
import { useAuth } from "./useAuth";

const POLL_MS = 30_000;

export const useNotificationCount = () => {
  const { currentUser, firebaseUser } = useAuth();
  const uid = currentUser?.uid ?? firebaseUser?.uid;
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!uid) {
      setUnreadCount(0);
      setLoading(false);
      return;
    }
    try {
      const { count } = await api.getUnreadNotificationCount();
      setUnreadCount(count);
    } catch {
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    void refresh();
    if (!uid) return;
    const id = window.setInterval(() => void refresh(), POLL_MS);
    return () => window.clearInterval(id);
  }, [uid, refresh]);

  return { unreadCount, loading, refresh };
};
