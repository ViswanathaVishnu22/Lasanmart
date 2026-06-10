import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { getBusinessOwnerContext } from "./platform.service.js";
import { getUserById } from "./user.service.js";
import { notifyStaff, notifyUser } from "./notification.service.js";

const STAFF_ROLES = new Set(["provider", "admin", "team_member"]);
const SUPPORT_DISPLAY_NAME = "LaSan Mart Support";

export interface ChatConversationRecord {
  id: string;
  businessOwnerId: string;
  participantName: string;
  participantSubtitle: string;
  participantAvatar: string;
  lastMessagePreview: string;
  lastMessageAt: Date | null;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessageRecord {
  id: string;
  conversationId: string;
  senderUid: string;
  body: string;
  isMine: boolean;
  createdAt: Date;
}

interface ConversationRow {
  id: string;
  business_owner_id: string;
  last_message_preview: string;
  last_message_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_uid: string;
  body: string;
  created_at: Date;
}

const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
};

const isStaffRole = (role: string | undefined): boolean =>
  Boolean(role && STAFF_ROLES.has(role));

const assertConversationAccess = async (
  conversationId: string,
  uid: string,
  role: string | undefined,
): Promise<ConversationRow> => {
  const result = await pool.query<ConversationRow>(
    `SELECT * FROM chat_conversations WHERE id = $1`,
    [conversationId],
  );
  const row = result.rows[0];
  if (!row) throw new ApiError(404, "Conversation not found");

  if (role === "business_owner" && row.business_owner_id !== uid) {
    throw new ApiError(403, "Forbidden");
  }
  if (role === "business_owner") return row;
  if (!isStaffRole(role)) throw new ApiError(403, "Forbidden");
  return row;
};

const unreadCountForUser = async (conversationId: string, uid: string): Promise<number> => {
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count
     FROM chat_messages m
     LEFT JOIN chat_read_receipts r
       ON r.conversation_id = m.conversation_id AND r.user_uid = $2
     WHERE m.conversation_id = $1
       AND m.sender_uid <> $2
       AND m.created_at > COALESCE(r.last_read_at, '1970-01-01'::timestamptz)`,
    [conversationId, uid],
  );
  return Number(result.rows[0]?.count ?? 0);
};

const toConversationForViewer = async (
  row: ConversationRow,
  viewerUid: string,
  viewerRole: string | undefined,
): Promise<ChatConversationRecord> => {
  const unread = await unreadCountForUser(row.id, viewerUid);

  if (viewerRole === "business_owner") {
    return {
      id: row.id,
      businessOwnerId: row.business_owner_id,
      participantName: SUPPORT_DISPLAY_NAME,
      participantSubtitle: "Platform support",
      participantAvatar: "LM",
      lastMessagePreview: row.last_message_preview,
      lastMessageAt: row.last_message_at,
      unreadCount: unread,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  const ctx = await getBusinessOwnerContext(row.business_owner_id);
  const displayName = ctx.companyName || ctx.contactName;

  return {
    id: row.id,
    businessOwnerId: row.business_owner_id,
    participantName: displayName,
    participantSubtitle: ctx.contactName !== ctx.companyName ? ctx.contactName : ctx.location,
    participantAvatar: initials(displayName),
    lastMessagePreview: row.last_message_preview,
    lastMessageAt: row.last_message_at,
    unreadCount: unread,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const ensureConversationForBusinessOwner = async (
  businessOwnerId: string,
): Promise<ConversationRow> => {
  const user = await getUserById(businessOwnerId);
  if (!user || user.role !== "business_owner") {
    throw new ApiError(404, "Business owner not found");
  }

  const existing = await pool.query<ConversationRow>(
    `SELECT * FROM chat_conversations WHERE business_owner_id = $1`,
    [businessOwnerId],
  );
  if (existing.rows[0]) return existing.rows[0];

  const created = await pool.query<ConversationRow>(
    `INSERT INTO chat_conversations (business_owner_id)
     VALUES ($1)
     RETURNING *`,
    [businessOwnerId],
  );
  return created.rows[0]!;
};

export const listConversationsForUser = async (
  uid: string,
  role: string | undefined,
  search?: string,
): Promise<ChatConversationRecord[]> => {
  if (role === "business_owner") {
    const row = await ensureConversationForBusinessOwner(uid);
    return [await toConversationForViewer(row, uid, role)];
  }

  if (!isStaffRole(role)) {
    throw new ApiError(403, "Forbidden");
  }

  const term = search?.trim().toLowerCase() ?? "";
  const result = await pool.query<ConversationRow>(
    `SELECT c.*
     FROM chat_conversations c
     ORDER BY c.last_message_at DESC NULLS LAST, c.updated_at DESC`,
  );

  let rows = result.rows;
  if (term) {
    const filtered: ConversationRow[] = [];
    for (const row of rows) {
      const ctx = await getBusinessOwnerContext(row.business_owner_id);
      const haystack = `${ctx.companyName} ${ctx.contactName} ${ctx.location}`.toLowerCase();
      if (haystack.includes(term)) filtered.push(row);
    }
    rows = filtered;
  }

  return Promise.all(rows.map((row) => toConversationForViewer(row, uid, role)));
};

export const getConversationForUser = async (
  conversationId: string,
  uid: string,
  role: string | undefined,
): Promise<ChatConversationRecord> => {
  const row = await assertConversationAccess(conversationId, uid, role);
  return toConversationForViewer(row, uid, role);
};

export const getOrCreateConversationByBusinessOwner = async (
  businessOwnerId: string,
  staffUid: string,
  staffRole: string | undefined,
): Promise<ChatConversationRecord> => {
  if (!isStaffRole(staffRole)) throw new ApiError(403, "Forbidden");
  const row = await ensureConversationForBusinessOwner(businessOwnerId);
  return toConversationForViewer(row, staffUid, staffRole);
};

export const listMessages = async (
  conversationId: string,
  uid: string,
  role: string | undefined,
  limit = 50,
): Promise<ChatMessageRecord[]> => {
  await assertConversationAccess(conversationId, uid, role);

  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const result = await pool.query<MessageRow>(
    `SELECT * FROM chat_messages
     WHERE conversation_id = $1
     ORDER BY created_at ASC
     LIMIT $2`,
    [conversationId, safeLimit],
  );

  return result.rows.map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    senderUid: row.sender_uid,
    body: row.body,
    isMine: row.sender_uid === uid,
    createdAt: row.created_at,
  }));
};

export const sendMessage = async (
  conversationId: string,
  senderUid: string,
  role: string | undefined,
  body: string,
): Promise<ChatMessageRecord> => {
  const trimmed = body.trim();
  if (!trimmed) throw new ApiError(400, "Message cannot be empty");
  if (trimmed.length > 4000) throw new ApiError(400, "Message is too long");

  const conversation = await assertConversationAccess(conversationId, senderUid, role);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const inserted = await client.query<MessageRow>(
      `INSERT INTO chat_messages (conversation_id, sender_uid, body)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [conversationId, senderUid, trimmed],
    );

    const preview = trimmed.length > 120 ? `${trimmed.slice(0, 117)}...` : trimmed;
    await client.query(
      `UPDATE chat_conversations
       SET last_message_preview = $1, last_message_at = NOW(), updated_at = NOW()
       WHERE id = $2`,
      [preview, conversationId],
    );

    await client.query(
      `INSERT INTO chat_read_receipts (conversation_id, user_uid, last_read_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (conversation_id, user_uid)
       DO UPDATE SET last_read_at = NOW()`,
      [conversationId, senderUid],
    );

    await client.query("COMMIT");

    const message = inserted.rows[0]!;

    if (role === "business_owner") {
      const ctx = await getBusinessOwnerContext(conversation.business_owner_id);
      await notifyStaff({
        type: "message",
        title: `${ctx.contactName} from ${ctx.companyName}`,
        body: preview,
        link: `/provider/chat/${conversationId}`,
        senderName: ctx.contactName,
        senderId: conversation.business_owner_id,
        relatedEntityId: conversationId,
        relatedEntityType: "chat",
        metadata: { source: "client", companyName: ctx.companyName },
      });
    } else {
      await notifyUser(conversation.business_owner_id, {
        type: "message",
        title: "New message from LaSan Mart Support",
        body: preview,
        link: `/business/chat/${conversationId}`,
        senderName: "LaSan Mart Support",
        relatedEntityId: conversationId,
        relatedEntityType: "chat",
        metadata: { source: "support" },
      });
    }

    return {
      id: message.id,
      conversationId: message.conversation_id,
      senderUid: message.sender_uid,
      body: message.body,
      isMine: true,
      createdAt: message.created_at,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const markConversationRead = async (
  conversationId: string,
  uid: string,
  role: string | undefined,
): Promise<void> => {
  await assertConversationAccess(conversationId, uid, role);
  await pool.query(
    `INSERT INTO chat_read_receipts (conversation_id, user_uid, last_read_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (conversation_id, user_uid)
     DO UPDATE SET last_read_at = NOW()`,
    [conversationId, uid],
  );
};

export const countTotalUnreadForUser = async (
  uid: string,
  role: string | undefined,
): Promise<number> => {
  const conversations = await listConversationsForUser(uid, role);
  return conversations.reduce((sum, c) => sum + c.unreadCount, 0);
};
