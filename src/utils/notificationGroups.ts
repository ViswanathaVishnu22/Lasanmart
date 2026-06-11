export type NotificationGroupLabel = "Today" | "Yesterday" | "Older";

export const getNotificationGroup = (date: Date): NotificationGroupLabel => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfToday) return "Today";
  if (date >= startOfYesterday) return "Yesterday";
  return "Older";
};

export const groupNotificationsByDate = <T extends { createdAt: string }>(
  items: T[],
): Array<{ label: NotificationGroupLabel; items: T[] }> => {
  const groups: Record<NotificationGroupLabel, T[]> = {
    Today: [],
    Yesterday: [],
    Older: [],
  };

  for (const item of items) {
    groups[getNotificationGroup(new Date(item.createdAt))].push(item);
  }

  return (["Today", "Yesterday", "Older"] as const)
    .filter((label) => groups[label].length > 0)
    .map((label) => ({ label, items: groups[label] }));
};

export const formatNotificationDate = (date: Date): string =>
  date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

export const formatNotificationTime = (date: Date): string =>
  date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });

export const notificationSourceLabel = (
  metadata?: Record<string, unknown>,
  type?: string,
): string => {
  const source = metadata?.source;
  if (source === "client") return "Client";
  if (source === "support") return "LaSan Mart Support";
  if (source === "system") return "LaSan Mart";
  if (type === "lead" || type === "bundle_interest" || type === "cart_enquiry" || type === "enquiry") {
    return "Client";
  }
  if (type === "message" || type === "support") return "LaSan Mart Support";
  if (type === "project" || type === "payment" || type === "system") return "LaSan Mart";
  if (type === "catalog" || type === "offer" || type === "ad") return "LaSan Mart";
  return "Platform";
};

export const notificationFromLabel = (
  title: string,
  senderName?: string,
  metadata?: Record<string, unknown>,
  type?: string,
): string => {
  if (senderName?.trim()) return senderName.trim();
  const fromTitle = title.includes(" from ") ? title.split(" from ")[0]?.trim() : "";
  if (fromTitle) return fromTitle;
  return notificationSourceLabel(metadata, type);
};
