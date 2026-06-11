import { pool } from "../db/pool.js";
import { getBusinessOwnerUserIds, getStaffUserIds } from "./platform.service.js";

export type NotificationType =
  | "lead"
  | "booking"
  | "project"
  | "payment"
  | "system"
  | "message"
  | "enquiry"
  | "bundle_interest"
  | "cart_enquiry"
  | "support"
  | "catalog"
  | "offer"
  | "ad";

export interface NotificationRecord {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  link?: string;
  senderName?: string;
  senderId?: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

interface NotificationRow {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  link: string | null;
  sender_name: string | null;
  sender_id: string | null;
  related_entity_id: string | null;
  related_entity_type: string | null;
  metadata: Record<string, unknown> | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateNotificationInput {
  type: NotificationType;
  title: string;
  body: string;
  link?: string;
  senderName?: string;
  senderId?: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  metadata?: Record<string, unknown>;
}

const toNotification = (row: NotificationRow): NotificationRecord => ({
  id: row.id,
  userId: row.user_id,
  type: row.type,
  title: row.title,
  body: row.body,
  read: row.read,
  link: row.link ?? undefined,
  senderName: row.sender_name ?? undefined,
  senderId: row.sender_id ?? undefined,
  relatedEntityId: row.related_entity_id ?? undefined,
  relatedEntityType: row.related_entity_type ?? undefined,
  metadata: row.metadata && typeof row.metadata === "object" ? row.metadata : {},
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const insertNotification = async (
  userId: string,
  input: CreateNotificationInput,
): Promise<void> => {
  await pool.query(
    `INSERT INTO notifications (
      user_id, type, title, body, link, read,
      sender_name, sender_id, related_entity_id, related_entity_type, metadata
    ) VALUES ($1, $2, $3, $4, $5, FALSE, $6, $7, $8, $9, $10::jsonb)`,
    [
      userId,
      input.type,
      input.title,
      input.body,
      input.link ?? null,
      input.senderName ?? null,
      input.senderId ?? null,
      input.relatedEntityId ?? null,
      input.relatedEntityType ?? null,
      JSON.stringify(input.metadata ?? {}),
    ],
  );
};

export const notifyStaff = async (input: CreateNotificationInput): Promise<void> => {
  const staffIds = await getStaffUserIds();
  if (staffIds.length === 0) {
    console.warn("[notifications] No provider/admin users in database — notification not stored");
    return;
  }

  await Promise.all(staffIds.map((userId) => insertNotification(userId, input)));
};

export const notifyUser = async (userId: string, input: CreateNotificationInput): Promise<void> => {
  await insertNotification(userId, input);
};

export const notifyAllBusinessOwners = async (input: CreateNotificationInput): Promise<void> => {
  const ownerIds = await getBusinessOwnerUserIds();
  if (ownerIds.length === 0) {
    console.warn("[notifications] No business owners in database — broadcast skipped");
    return;
  }
  await Promise.all(ownerIds.map((userId) => insertNotification(userId, input)));
};

export const listNotificationsForUser = async (userId: string): Promise<NotificationRecord[]> => {
  const result = await pool.query<NotificationRow>(
    `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [userId],
  );
  return result.rows.map(toNotification);
};

export const getNotificationForUser = async (
  userId: string,
  notificationId: string,
): Promise<NotificationRecord | null> => {
  const result = await pool.query<NotificationRow>(
    `SELECT * FROM notifications WHERE id = $1 AND user_id = $2`,
    [notificationId, userId],
  );
  return result.rows[0] ? toNotification(result.rows[0]) : null;
};

export const markNotificationRead = async (userId: string, notificationId: string): Promise<void> => {
  await pool.query(
    `UPDATE notifications SET read = TRUE, updated_at = NOW()
     WHERE id = $1 AND user_id = $2`,
    [notificationId, userId],
  );
};

export const markAllNotificationsRead = async (userId: string): Promise<void> => {
  await pool.query(
    `UPDATE notifications SET read = TRUE, updated_at = NOW()
     WHERE user_id = $1 AND read = FALSE`,
    [userId],
  );
};

export const countUnreadNotifications = async (userId: string): Promise<number> => {
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM notifications WHERE user_id = $1 AND read = FALSE`,
    [userId],
  );
  return Number(result.rows[0]?.count ?? 0);
};
