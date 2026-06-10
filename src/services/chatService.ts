import { apiFetch } from "../lib/apiClient";
import type { ChatConversation, ChatMessage } from "../types/chat";

interface ApiConversation {
  id: string;
  businessOwnerId: string;
  participantName: string;
  participantSubtitle: string;
  participantAvatar: string;
  lastMessagePreview: string;
  lastMessageAt: string | null;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ApiMessage {
  id: string;
  conversationId: string;
  senderUid: string;
  body: string;
  isMine: boolean;
  createdAt: string;
}

const toConversation = (row: ApiConversation): ChatConversation => ({
  id: row.id,
  businessOwnerId: row.businessOwnerId,
  participantName: row.participantName,
  participantSubtitle: row.participantSubtitle,
  participantAvatar: row.participantAvatar,
  lastMessagePreview: row.lastMessagePreview,
  lastMessageAt: row.lastMessageAt,
  unreadCount: row.unreadCount,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const toMessage = (row: ApiMessage): ChatMessage => ({
  id: row.id,
  conversationId: row.conversationId,
  senderUid: row.senderUid,
  body: row.body,
  isMine: row.isMine,
  createdAt: row.createdAt,
});

const SUPPORT_NAME = "LaSan Mart Support";

export const listChatConversations = async (search?: string): Promise<ChatConversation[]> => {
  const query = search?.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
  const { conversations } = await apiFetch<{ conversations: ApiConversation[] }>(
    `/chat${query}`,
  );
  return conversations.map(toConversation);
};

/** Opens the LaSan Mart Support thread (business owners have one support conversation). */
export const getSupportConversation = async (): Promise<ChatConversation | null> => {
  const conversations = await listChatConversations();
  return (
    conversations.find((c) => c.participantName === SUPPORT_NAME) ?? conversations[0] ?? null
  );
};

export const getChatConversation = async (conversationId: string): Promise<ChatConversation> => {
  const { conversation } = await apiFetch<{ conversation: ApiConversation }>(
    `/chat/${conversationId}`,
  );
  return toConversation(conversation);
};

export const getChatConversationByBusinessOwner = async (
  businessOwnerId: string,
): Promise<ChatConversation> => {
  const { conversation } = await apiFetch<{ conversation: ApiConversation }>(
    `/chat/by-business/${encodeURIComponent(businessOwnerId)}`,
  );
  return toConversation(conversation);
};

export const listChatMessages = async (conversationId: string): Promise<ChatMessage[]> => {
  const { messages } = await apiFetch<{ messages: ApiMessage[] }>(
    `/chat/${conversationId}/messages`,
  );
  return messages.map(toMessage);
};

export const sendChatMessage = async (
  conversationId: string,
  body: string,
): Promise<ChatMessage> => {
  const { message } = await apiFetch<{ message: ApiMessage }>(
    `/chat/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
  );
  return toMessage(message);
};

export const markChatConversationRead = async (conversationId: string): Promise<void> => {
  await apiFetch(`/chat/${conversationId}/read`, { method: "POST" });
};

export const getChatUnreadCount = async (): Promise<number> => {
  const { count } = await apiFetch<{ count: number }>("/chat/unread-count");
  return count;
};

export const isConversationUuid = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

export const formatChatTime = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export const formatMessageTime = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
};
