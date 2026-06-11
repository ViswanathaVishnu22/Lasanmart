import { useCallback, useEffect, useState } from "react";
import { Bell, MessageCircle, CheckCircle, ArrowLeft, Star, ChevronRight } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import Card from "../../components/ui/Card";
import { api, type ApiNotification } from "../../../lib/apiClient";
import { formatTimeAgo } from "../../../utils/formatTimeAgo";
import { groupNotificationsByDate } from "../../../utils/notificationGroups";
import { useAuth } from "../../../hooks/useAuth";
import { useNotificationCount } from "../../../hooks/useNotificationCount";

const leadIcon = { icon: MessageCircle, color: "text-blue-600", bg: "bg-blue-100" };
const projectIcon = { icon: Star, color: "text-amber-600", bg: "bg-amber-100" };
const defaultIcon = { icon: CheckCircle, color: "text-primary", bg: "bg-purple-100" };

const iconForType = (type: string) => {
  if (type === "lead" || type === "bundle_interest" || type === "enquiry" || type === "cart_enquiry") {
    return leadIcon;
  }
  if (type === "project") return projectIcon;
  if (type === "message") return leadIcon;
  if (type === "catalog" || type === "offer" || type === "ad") return defaultIcon;
  return defaultIcon;
};

type DisplayNotification = ApiNotification & {
  time: string;
  icon: typeof MessageCircle;
  color: string;
  bg: string;
};

export default function NotificationsScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const basePath = location.pathname.startsWith("/provider") ? "/provider" : "/business";
  const { unreadCount, refresh: refreshCount } = useNotificationCount();
  const [notifications, setNotifications] = useState<DisplayNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { notifications: items } = await api.getNotifications();
      setNotifications(
        items.map((n) => {
          const meta = iconForType(n.type);
          return {
            ...n,
            time: formatTimeAgo(new Date(n.createdAt)),
            icon: meta.icon,
            color: meta.color,
            bg: meta.bg,
          };
        }),
      );
      await refreshCount();
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [refreshCount]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications, currentUser?.uid]);

  const handleNotificationClick = async (notification: DisplayNotification) => {
    if (!notification.read) {
      try {
        await api.markNotificationRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n)),
        );
        await refreshCount();
      } catch {
        // continue to detail even if mark-read fails
      }
    }
    navigate(`${basePath}/notifications/${notification.id}`);
  };

  const grouped = groupNotificationsByDate(notifications);

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-6">
      <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white shadow-md">
        <div className="px-4 pt-6 pb-6 safe-top">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-white/10 rounded-xl transition shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold mb-1">Notifications</h1>
                <p className="text-white/80 text-sm">
                  {loading ? "Loading..." : `${unreadCount} unread`}
                </p>
              </div>
            </div>
            <button className="p-2 hover:bg-white/10 rounded-xl transition">
              <Bell className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="hidden lg:block px-6 py-6 bg-white border-b border-border">
        <div className="max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)} className="p-2 hover:bg-accent rounded-xl transition">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
              <p className="text-muted-foreground mt-1">
                {loading ? "Loading..." : `${unreadCount} unread`}
              </p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => void api.markAllNotificationsRead().then(() => loadNotifications())}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Mark all as read
            </button>
          )}
        </div>
      </div>

      <div className="px-4 lg:px-8 py-6 lg:max-w-7xl lg:mx-auto">
        {loading ? (
          <p className="text-center text-muted-foreground py-12">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No notifications yet</p>
        ) : (
          <div className="space-y-6">
            {grouped.map((group) => (
              <div key={group.label}>
                <h2 className="text-sm font-semibold text-muted-foreground mb-3 px-1">{group.label}</h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-4">
                  {group.items.map((notification) => {
                    const display = notification as DisplayNotification;
                    const Icon = display.icon;
                    return (
                      <Card
                        key={display.id}
                        hover
                        onClick={() => void handleNotificationClick(display)}
                        className={`p-4 lg:p-5 cursor-pointer transition ${
                          !display.read
                            ? "border-l-4 border-l-primary bg-primary/[0.03]"
                            : "bg-card"
                        }`}
                      >
                        <div className="flex items-start gap-3 lg:gap-4">
                          <div
                            className={`${display.bg} w-10 h-10 lg:w-12 lg:h-12 rounded-full flex items-center justify-center shrink-0`}
                          >
                            <Icon className={`w-5 h-5 lg:w-6 lg:h-6 ${display.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-1 gap-2">
                              <h3
                                className={`text-sm lg:text-base truncate ${
                                  !display.read ? "font-bold text-foreground" : "font-medium text-muted-foreground"
                                }`}
                              >
                                {display.title}
                              </h3>
                              <div className="flex items-center gap-2 shrink-0">
                                {!display.read && (
                                  <div className="w-2 h-2 bg-primary rounded-full" />
                                )}
                                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2 line-clamp-2">{display.body}</p>
                            <p className="text-xs text-muted-foreground">{display.time}</p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
