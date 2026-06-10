import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import {
  ArrowLeft,
  Send,
  Search,
  Menu,
  X,
  LogOut,
  Loader2,
  MessageSquare,
} from "lucide-react";
import Card from "../../components/ui/Card";
import { toast } from "sonner";
import { useAuth } from "../../../hooks/useAuth";
import { useStaffPermissions } from "../../../hooks/useStaffPermissions";
import {
  formatChatTime,
  formatMessageTime,
  getChatConversation,
  getChatConversationByBusinessOwner,
  isConversationUuid,
  listChatConversations,
  listChatMessages,
  markChatConversationRead,
  sendChatMessage,
} from "../../../services/chatService";
import type { ChatConversation, ChatMessage } from "../../../types/chat";

const POLL_MS = 8000;

export default function ChatScreen() {
  const navigate = useNavigate();
  const { chatId } = useParams();
  const location = useLocation();
  const { logout, currentUser } = useAuth();
  const { filteredMenuItems: menuItems } = useStaffPermissions();

  const [message, setMessage] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [resolvingId, setResolvingId] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const basePath = location.pathname.startsWith("/provider") ? "/provider" : "/business";
  const isProvider = basePath === "/provider";
  const isBusinessOwner = currentUser?.role === "business_owner";

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadConversations = useCallback(async () => {
    try {
      const rows = await listChatConversations(search);
      setConversations(rows);
    } catch (error) {
      console.error("[chat] Failed to load conversations", error);
      toast.error("Could not load conversations");
    } finally {
      setLoadingList(false);
    }
  }, [search]);

  const loadThread = useCallback(
    async (conversationId: string, silent = false) => {
      if (!silent) setLoadingThread(true);
      try {
        const [conversation, threadMessages] = await Promise.all([
          getChatConversation(conversationId),
          listChatMessages(conversationId),
        ]);
        setActiveConversation(conversation);
        setMessages(threadMessages);
        await markChatConversationRead(conversationId);
        if (!silent) scrollToBottom();
      } catch (error) {
        console.error("[chat] Failed to load thread", error);
        if (!silent) toast.error("Could not load conversation");
      } finally {
        if (!silent) setLoadingThread(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (chatId) return;
    setLoadingList(true);
    void loadConversations();
  }, [chatId, loadConversations]);

  useEffect(() => {
    if (!chatId) return;

    const resolveAndLoad = async () => {
      if (isConversationUuid(chatId)) {
        await loadThread(chatId);
        return;
      }

      if (!isProvider) {
        toast.error("Invalid conversation");
        navigate(`${basePath}/chat`, { replace: true });
        return;
      }

      setResolvingId(true);
      try {
        const conversation = await getChatConversationByBusinessOwner(chatId);
        navigate(`${basePath}/chat/${conversation.id}`, { replace: true });
      } catch (error) {
        console.error("[chat] Failed to resolve business owner chat", error);
        toast.error("Could not open conversation");
        navigate(`${basePath}/chat`, { replace: true });
      } finally {
        setResolvingId(false);
      }
    };

    void resolveAndLoad();
  }, [chatId, basePath, isProvider, loadThread, navigate]);

  useEffect(() => {
    if (!chatId || !isConversationUuid(chatId)) return;

    const id = window.setInterval(() => {
      void loadThread(chatId, true);
    }, POLL_MS);

    return () => window.clearInterval(id);
  }, [chatId, loadThread]);

  useEffect(() => {
    if (messages.length > 0) scrollToBottom();
  }, [messages.length]);

  const handleSend = async () => {
    if (!message.trim() || !chatId || !isConversationUuid(chatId) || sending) return;

    setSending(true);
    const text = message.trim();
    setMessage("");
    try {
      const sent = await sendChatMessage(chatId, text);
      setMessages((prev) => [...prev, sent]);
      scrollToBottom();
    } catch (error) {
      console.error("[chat] Send failed", error);
      setMessage(text);
      toast.error("Could not send message");
    } finally {
      setSending(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed", error);
      toast.error("Could not sign you out. Please try again.");
    }
  };

  if (!chatId) {
    return (
      <div className="min-h-screen bg-background pb-20">
        {isProvider && showMenu && (
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowMenu(false)} />
        )}

        {isProvider && (
          <div
            className={`fixed top-0 left-0 h-full w-72 bg-white shadow-xl z-50 transform transition-transform duration-300 flex flex-col ${
              showMenu ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-foreground">Menu</h2>
                <button
                  onClick={() => setShowMenu(false)}
                  className="p-2 hover:bg-accent rounded-xl transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      onClick={() => {
                        navigate(item.path);
                        setShowMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-accent transition text-left"
                    >
                      <Icon className="w-5 h-5 text-muted-foreground" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-6 pb-24 border-t border-border">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </div>
        )}

        <div className="lg:hidden sticky top-0 z-40 bg-gradient-to-br from-primary to-purple-700 text-white rounded-b-3xl">
          <div className="px-4 pt-6 pb-8 safe-top">
            <h1 className="text-2xl font-bold mb-2">Messages</h1>
            <p className="text-sm text-white/80 mb-6">
              {isBusinessOwner
                ? "Chat with LaSan Mart support"
                : "Messages from business owners"}
            </p>
            <div className="relative flex items-center gap-3">
              {isProvider && (
                <button
                  onClick={() => setShowMenu(true)}
                  className="p-2 hover:bg-white/10 rounded-xl transition shrink-0"
                >
                  <Menu className="w-6 h-6 text-white" />
                </button>
              )}
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder={isProvider ? "Search business owners..." : "Search..."}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white text-foreground rounded-2xl focus:outline-none focus:ring-2 focus:ring-white/50"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="hidden lg:block px-6 py-6 bg-white border-b border-border">
          <div className="max-w-7xl flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">Messages</h1>
              <p className="text-muted-foreground">
                {isBusinessOwner
                  ? "Chat with LaSan Mart support"
                  : `${conversations.length} business owner conversation${conversations.length === 1 ? "" : "s"}`}
              </p>
            </div>
            {isProvider && (
              <div className="relative w-96">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search business owners..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-12 pr-4 py-2.5 bg-gray-100 text-foreground rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            )}
          </div>
        </div>

        <div className="px-4 lg:px-8 py-4 lg:py-6 pb-28 lg:pb-6 lg:max-w-7xl lg:mx-auto">
          {loadingList ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-16 px-6">
              <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No conversations yet</h3>
              <p className="text-muted-foreground text-sm">
                {isBusinessOwner
                  ? "Your support chat will appear here."
                  : "When business owners message you, conversations will appear here."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:gap-4">
              {conversations.map((chat) => (
                <Card
                  key={chat.id}
                  hover
                  onClick={() => navigate(`${basePath}/chat/${chat.id}`)}
                  className="p-4 lg:p-5"
                >
                  <div className="flex items-center gap-3 lg:gap-4">
                    <div className="w-12 h-12 lg:w-14 lg:h-14 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                      <span className="font-semibold text-primary text-sm lg:text-base">
                        {chat.participantAvatar}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 py-0.5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <h3 className="font-semibold text-sm lg:text-base truncate">
                          {chat.participantName}
                        </h3>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatChatTime(chat.lastMessageAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-muted-foreground truncate leading-snug">
                          {chat.lastMessagePreview || chat.participantSubtitle || "No messages yet"}
                        </p>
                        {chat.unreadCount > 0 && (
                          <span className="min-w-5 h-5 px-1.5 bg-primary text-white text-xs rounded-full flex items-center justify-center shrink-0">
                            {chat.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (resolvingId || loadingThread || !activeConversation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <div className="lg:hidden bg-gradient-to-br from-primary to-purple-700 text-white shrink-0">
        <div className="px-4 py-4 flex items-center gap-3 safe-top">
          <button
            onClick={() => navigate(`${basePath}/chat`)}
            className="p-2 hover:bg-white/10 rounded-xl transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
            <span className="font-semibold">{activeConversation.participantAvatar}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold truncate">{activeConversation.participantName}</h2>
            <p className="text-xs text-white/80 truncate">
              {activeConversation.participantSubtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="hidden lg:block bg-white border-b border-border shrink-0">
        <div className="px-6 py-4 flex items-center gap-4 max-w-5xl mx-auto">
          <button
            onClick={() => navigate(`${basePath}/chat`)}
            className="p-2 hover:bg-accent rounded-xl transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
            <span className="font-semibold text-primary">
              {activeConversation.participantAvatar}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-lg truncate">{activeConversation.participantName}</h2>
            <p className="text-sm text-muted-foreground truncate">
              {activeConversation.participantSubtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 lg:px-8 py-6 pb-36 lg:pb-32 space-y-2 lg:max-w-5xl lg:mx-auto lg:w-full">
        {messages.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">
            No messages yet. Say hello to start the conversation.
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.isMine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%]">
                <div
                  className={`px-3 py-2 shadow-sm ${
                    msg.isMine
                      ? "bg-[#dcf8c6] text-gray-900 rounded-lg rounded-tr-none"
                      : "bg-white text-gray-900 rounded-lg rounded-tl-none border border-border"
                  }`}
                >
                  <p className="text-[15px] leading-[1.4] break-words">{msg.body}</p>
                  <p
                    className={`text-[11px] text-gray-500 mt-1 ${msg.isMine ? "text-right" : ""}`}
                  >
                    {formatMessageTime(msg.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="fixed bottom-20 lg:bottom-0 left-0 right-0 lg:max-w-5xl lg:mx-auto lg:w-full bg-white px-4 lg:px-8 py-4 z-30 border-t border-border">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
              placeholder="Type a message..."
              disabled={sending}
              className="w-full px-4 py-3 bg-input-background border border-border rounded-3xl focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!message.trim() || sending}
            className="p-3 bg-primary text-white rounded-full hover:opacity-90 transition shrink-0 disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
