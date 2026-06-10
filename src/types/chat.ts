export interface ChatConversation {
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

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderUid: string;
  body: string;
  isMine: boolean;
  createdAt: string;
}
