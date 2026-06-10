import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import Card from "../../components/ui/Card";
import { api, type ApiNotification } from "../../../lib/apiClient";
import {
  formatNotificationDate,
  formatNotificationTime,
  notificationFromLabel,
  notificationSourceLabel,
} from "../../../utils/notificationGroups";
import { useNotificationCount } from "../../../hooks/useNotificationCount";

export default function NotificationDetailScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { notificationId } = useParams();
  const basePath = location.pathname.startsWith("/provider") ? "/provider" : "/business";
  const { refresh: refreshCount } = useNotificationCount();
  const [notification, setNotification] = useState<ApiNotification | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!notificationId) {
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const { notification: item } = await api.getNotification(notificationId);
        setNotification(item);
        if (!item.read) {
          await api.markNotificationRead(notificationId);
          setNotification({ ...item, read: true });
          await refreshCount();
        }
      } catch {
        setNotification(null);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [notificationId, refreshCount]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!notification) {
    return (
      <div className="min-h-screen bg-background px-4 py-12 text-center">
        <p className="text-muted-foreground mb-4">Notification not found.</p>
        <button
          onClick={() => navigate(`${basePath}/notifications`)}
          className="text-primary font-semibold"
        >
          Back to Notifications
        </button>
      </div>
    );
  }

  const created = new Date(notification.createdAt);
  const source = notificationSourceLabel(notification.metadata, notification.type);
  const fromName = notificationFromLabel(
    notification.title,
    notification.senderName,
    notification.metadata,
    notification.type,
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="bg-gradient-to-br from-primary to-purple-700 text-white px-4 pt-6 pb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`${basePath}/notifications`)}
            className="p-2 hover:bg-white/10 rounded-xl transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Notification Details</h1>
        </div>
      </div>

      <div className="px-4 py-6 space-y-4 max-w-2xl mx-auto">
        <Card className="p-5 space-y-4">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Title</p>
            <h2 className="text-lg font-bold">{notification.title}</h2>
          </div>

          <div>
            <p className="text-xs text-muted-foreground mb-1">Message</p>
            <p className="text-sm leading-relaxed">{notification.body}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Received</p>
              <p className="text-sm font-medium">{formatNotificationDate(created)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Time</p>
              <p className="text-sm font-medium">{formatNotificationTime(created)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Type</p>
              <p className="text-sm font-medium capitalize">{notification.type.replace(/_/g, " ")}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Status</p>
              <p className="text-sm font-medium">{notification.read ? "Read" : "Unread"}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Source</p>
              <p className="text-sm font-medium">{source}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">From</p>
              <p className="text-sm font-medium">{fromName}</p>
            </div>
          </div>

          {source === "Client" && (
            <div>
              <p className="text-xs text-muted-foreground mb-1">Support</p>
              <p className="text-sm font-medium">Contact LaSan Mart Support</p>
            </div>
          )}

          {notification.link && (
            <button
              onClick={() => navigate(notification.link!)}
              className="w-full py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition"
            >
              Open Related Page
            </button>
          )}
        </Card>
      </div>
    </div>
  );
}
