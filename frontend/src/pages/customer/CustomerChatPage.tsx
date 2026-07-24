import { useEffect, useState, useRef, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import { useAuth } from "@/contexts/AuthContext"
import { getSocket } from "@/lib/socket"
import {
  MessageSquare,
  Send,
  ArrowLeft,
  Plus,
  Search,
  Headphones,
  X,
} from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ChatParticipant {
  user: { id: number; name: string; email: string; role: string; avatar?: string }
  role: string
  isActive: boolean
  unreadCount: number
}

interface ChatMessage {
  id: number
  sender: { id: number; name: string; avatar?: string; role?: string }
  content: string
  type: string
  createdAt: string
}

interface Chat {
  id: number
  type: string
  title: string
  status: string
  lastMessage_content?: string
  lastMessage_createdAt?: string
  participants: ChatParticipant[]
  unreadCount: number
}

const FALLBACK_CHATS: Chat[] = [
  { id: 1, type: "support", title: "Support Request - Order Issue", status: "active", lastMessage_content: "We're looking into this for you.", lastMessage_createdAt: "2026-07-23T10:30:00", participants: [{ user: { id: 100, name: "Admin Support", email: "admin@shop.com", role: "admin" }, role: "admin", isActive: true, unreadCount: 1 }], unreadCount: 1 },
  { id: 2, type: "direct", title: "", status: "active", lastMessage_content: "Thank you for your order!", lastMessage_createdAt: "2026-07-22T14:00:00", participants: [{ user: { id: 200, name: "Seller Store", email: "seller@shop.com", role: "client" }, role: "admin", isActive: true, unreadCount: 0 }], unreadCount: 0 },
]

const FALLBACK_MESSAGES: ChatMessage[] = [
  { id: 1, sender: { id: 100, name: "Admin Support" }, content: "Hello! How can we help you today?", type: "text", createdAt: "2026-07-23T10:00:00" },
  { id: 2, sender: { id: 0, name: "You" }, content: "I have an issue with my recent order #ORD-4001", type: "text", createdAt: "2026-07-23T10:15:00" },
  { id: 3, sender: { id: 100, name: "Admin Support" }, content: "We're looking into this for you. Could you share more details?", type: "text", createdAt: "2026-07-23T10:30:00" },
]

export default function CustomerChatPage() {
  const { user } = useAuth()
  const [chats, setChats] = useState<Chat[]>([])
  const [selectedChatId, setSelectedChatId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(true)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [showNewChat, setShowNewChat] = useState(false)
  const [supportSubject, setSupportSubject] = useState("")
  const [supportMessage, setSupportMessage] = useState("")
  const [sendingMessage, setSendingMessage] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null)

  const fetchChats = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: Chat[]; total: number }>("/chats?limit=50")
      setChats(res.data as any)
    } catch {
      setChats(FALLBACK_CHATS)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchChats() }, [fetchChats])

  const fetchMessages = useCallback(async (chatId: number) => {
    setMessagesLoading(true)
    try {
      const res = await api.get<{ data: Chat }>(`/chats/${chatId}`)
      const chat = res.data as any
      setMessages(chat.messages || [])
      setChats((prev) => prev.map((c) => c.id === chatId ? { ...c, unreadCount: 0 } : c))
    } catch {
      setMessages(FALLBACK_MESSAGES)
    } finally {
      setMessagesLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedChatId) fetchMessages(selectedChatId)
  }, [selectedChatId, fetchMessages])

  // Socket.io connection
  useEffect(() => {
    const socket = getSocket()
    socketRef.current = socket

    socket.on("new_message", (data: { chatId: number; message: ChatMessage }) => {
      if (data.chatId === selectedChatId) {
        setMessages((prev) => [...prev, data.message])
      }
      setChats((prev) => prev.map((c) =>
        c.id === data.chatId
          ? { ...c, lastMessage_content: data.message.content, lastMessage_createdAt: data.message.createdAt, unreadCount: c.id === selectedChatId ? 0 : c.unreadCount + 1 }
          : c
      ))
    })

    socket.on("joined_chat", (data: { chatId: number }) => {
      socket.emit("mark_read", { chatId: data.chatId })
    })

    return () => {
      socket.off("new_message")
      socket.off("joined_chat")
    }
  }, [selectedChatId])

  // Join/leave chat rooms
  useEffect(() => {
    const socket = socketRef.current
    if (!socket) return
    if (selectedChatId) {
      socket.emit("join_chat", { chatId: selectedChatId })
      return () => { socket.emit("leave_chat", { chatId: selectedChatId }) }
    }
  }, [selectedChatId])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChatId || sendingMessage) return
    const content = newMessage.trim()
    setNewMessage("")
    setSendingMessage(true)

    // Optimistic add
    const optimisticMsg: ChatMessage = {
      id: Date.now(),
      sender: { id: user?.id || 0, name: user?.name || "You", avatar: user?.avatar },
      content,
      type: "text",
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticMsg])

    try {
      const res = await api.post<{ data: ChatMessage }>(`/chats/${selectedChatId}/messages`, { content })
      setMessages((prev) => prev.map((m) => m.id === optimisticMsg.id ? res.data as any : m))
      setChats((prev) => prev.map((c) =>
        c.id === selectedChatId ? { ...c, lastMessage_content: content, lastMessage_createdAt: new Date().toISOString() } : c
      ))
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id))
    } finally {
      setSendingMessage(false)
    }
  }

  const createSupportChat = async () => {
    try {
      const res = await api.post<{ data: Chat }>("/chats/support", {
        subject: supportSubject || "Support Request",
        initialMessage: supportMessage,
      })
      const chat = res.data as any
      setChats((prev) => [chat, ...prev])
      setSelectedChatId(chat.id)
      setShowNewChat(false)
      setSupportSubject("")
      setSupportMessage("")
    } catch {
      // fallback
    }
  }

  const handleSelectChat = (chatId: number) => {
    setSelectedChatId(chatId)
    setShowSidebar(false)
  }

  const selectedChat = chats.find((c) => c.id === selectedChatId)
  const otherParticipant = selectedChat?.participants.find((p) => p.user.id !== user?.id)

  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.lastMessage_content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.participants.some((p) => p.user.name.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const chatList = (
    <div className="flex flex-col h-full">
      {/* Chat list header */}
      <div className="border-b border-gray-100 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-gray-900">Messages</h2>
          <Button size="sm" onClick={() => setShowNewChat(true)} className="rounded-xl">
            <Plus className="size-4" /> New
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <input
            className={INPUT + " pl-9 h-9"}
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="size-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <MessageSquare className="mb-3 size-10 text-gray-200" />
            <p className="text-sm font-medium text-gray-500">No conversations yet</p>
            <p className="text-xs text-gray-400 mt-1">Start a new chat or support request</p>
          </div>
        ) : (
          filteredChats.map((chat) => {
            const other = chat.participants.find((p) => p.user.id !== user?.id)
            const isActive = selectedChatId === chat.id
            return (
              <button
                key={chat.id}
                onClick={() => handleSelectChat(chat.id)}
                className={`w-full text-left border-b border-gray-50 px-4 py-3.5 transition-all ${
                  isActive ? "bg-primary/5" : "hover:bg-gray-50"
                }`}
              >
                <div className="flex gap-3">
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${
                    chat.type === "support" ? "bg-orange-500" : "bg-gray-500"
                  }`}>
                    {chat.type === "support" ? <Headphones className="size-4" /> : (other?.user.name?.charAt(0) || "U")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {chat.title || other?.user.name || "Chat"}
                      </p>
                      {chat.unreadCount > 0 && (
                        <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">{chat.unreadCount}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-400 truncate">{chat.lastMessage_content || "No messages yet"}</p>
                    {chat.lastMessage_createdAt && (
                      <p className="mt-1 text-[10px] text-gray-300">{formatDateTime(chat.lastMessage_createdAt)}</p>
                    )}
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>
    </div>
  )

  const chatMessages = (
    <div className="flex flex-col h-full">
      {/* Chat header */}
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 bg-white">
        <button onClick={() => setShowSidebar(true)} className="flex size-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 lg:hidden">
          <ArrowLeft className="size-5" />
        </button>
        <div className={`flex size-9 items-center justify-center rounded-full text-sm font-bold text-white ${
          selectedChat?.type === "support" ? "bg-orange-500" : "bg-gray-500"
        }`}>
          {selectedChat?.type === "support" ? <Headphones className="size-4" /> : (otherParticipant?.user.name?.charAt(0) || "U")}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{selectedChat?.title || otherParticipant?.user.name || "Chat"}</p>
          <p className="text-[10px] text-gray-400 capitalize">{selectedChat?.type} chat</p>
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50/50">
        {messagesLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="size-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="mb-3 size-10 text-gray-200" />
            <p className="text-sm text-gray-400">Start the conversation</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.sender.id === user?.id
            return (
              <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] sm:max-w-[65%] ${isOwn ? "order-2" : ""}`}>
                  {!isOwn && (
                    <p className="mb-1 text-[10px] font-medium text-gray-400">{msg.sender.name}</p>
                  )}
                  <div className={`rounded-2xl px-4 py-2.5 text-sm ${
                    isOwn
                      ? "bg-primary text-white rounded-br-md"
                      : "bg-white text-gray-800 shadow-sm border border-gray-100 rounded-bl-md"
                  }`}>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  <p className={`mt-1 text-[10px] text-gray-300 ${isOwn ? "text-right" : ""}`}>
                    {formatDateTime(msg.createdAt)}
                  </p>
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      {selectedChat?.status !== "closed" && (
        <div className="border-t border-gray-100 bg-white px-4 py-3">
          <div className="flex items-end gap-2">
            <Input
              className="flex-1 resize-none rounded-xl border-gray-200 bg-gray-50 min-h-[40px]"
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
            />
            <Button
              size="icon"
              className="size-10 shrink-0 rounded-xl"
              onClick={sendMessage}
              disabled={!newMessage.trim() || sendingMessage}
            >
              <Send className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Chat & Support</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Send messages, get help from our support team</p>
      </div>

      {/* Chat container */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="flex h-[calc(100vh-260px)] min-h-[400px]">
            {/* Sidebar - chat list */}
            <div className={`w-full sm:w-80 border-r border-gray-100 flex-shrink-0 ${showSidebar && !selectedChatId ? "block" : "hidden sm:block"} ${showSidebar && selectedChatId ? "hidden lg:block" : ""}`}>
              {chatList}
            </div>

            {/* Main - messages */}
            <div className={`flex-1 min-w-0 ${!showSidebar || selectedChatId ? "block" : "hidden sm:block"} ${!showSidebar && !selectedChatId ? "hidden sm:block" : ""}`}>
              {selectedChatId ? (
                chatMessages
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center px-4">
                  <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gray-100">
                    <MessageSquare className="size-7 text-gray-300" />
                  </div>
                  <p className="text-base font-semibold text-gray-900">Select a conversation</p>
                  <p className="mt-1 text-sm text-gray-400">Choose from existing chats or start a new one</p>
                  <Button className="mt-4 rounded-xl" onClick={() => setShowNewChat(true)}>
                    <Plus className="size-4" /> New Conversation
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* New chat modal */}
      {showNewChat && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-black/40 backdrop-blur-sm" onClick={() => setShowNewChat(false)}>
          <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Contact Support</h3>
              <button onClick={() => setShowNewChat(false)} className="flex size-8 items-center justify-center rounded-lg hover:bg-gray-100">
                <X className="size-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className={LABEL}>Subject</label>
                <Input className={INPUT} placeholder="What do you need help with?" value={supportSubject} onChange={(e) => setSupportSubject(e.target.value)} />
              </div>
              <div>
                <label className={LABEL}>Message</label>
                <textarea className={INPUT + " min-h-[80px] resize-none"} placeholder="Describe your issue..." value={supportMessage} onChange={(e) => setSupportMessage(e.target.value)} />
              </div>
              <Button className="w-full rounded-xl" onClick={createSupportChat}>
                <Headphones className="size-4" /> Start Support Chat
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
