import { useEffect, useState, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Link } from "react-router-dom"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import StatusBadge, { formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import {
  Headphones,
  MessageSquare,
  Phone,
  Mail,
  ChevronRight,
  ShoppingCart,
  Truck,
  RotateCcw,
  Heart,
  Settings,
  Plus,
  Send,
  ChevronDown,
  ChevronUp,
  FileText,
  Package,
  CreditCard,
  AlertCircle,
} from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface Ticket {
  id: number
  ticketNumber: string
  user_id: number
  category: string
  priority: string
  subject: string
  description: string
  status: string
  assignedTo_id?: number
  order_id?: number
  product_id?: number
  resolution?: string
  satisfaction?: number
  feedback?: string
  escalationLevel?: number
  created_at: string
  updated_at: string
}

interface TicketMessage {
  id: number
  ticket_id: number
  sender_id: number
  senderName?: string
  content: string
  isInternal: boolean
  attachments?: unknown[]
  created_at: string
}

const CATEGORIES = [
  { value: "product", label: "Product Issue", icon: Package, color: "bg-blue-100 text-blue-600" },
  { value: "order", label: "Order Issue", icon: ShoppingCart, color: "bg-purple-100 text-purple-600" },
  { value: "payment", label: "Payment", icon: CreditCard, color: "bg-amber-100 text-amber-600" },
  { value: "delivery", label: "Delivery", icon: Truck, color: "bg-emerald-100 text-emerald-600" },
  { value: "return", label: "Return/Refund", icon: RotateCcw, color: "bg-red-100 text-red-600" },
  { value: "account", label: "Account", icon: Settings, color: "bg-gray-100 text-gray-600" },
  { value: "technical", label: "Technical", icon: AlertCircle, color: "bg-orange-100 text-orange-600" },
  { value: "general", label: "General", icon: Headphones, color: "bg-violet-100 text-violet-600" },
]

const faqItems = [
  { q: "How do I track my order?", a: "Go to Orders > click any order > View tracking details with real-time updates.", icon: Truck, link: "/customer/dashboard/orders" },
  { q: "How do I contact support?", a: "Click 'New Ticket' below or go to Chat & Support for live chat.", icon: MessageSquare, link: "/customer/dashboard/chat" },
  { q: "How do I update my address?", a: "Go to Settings > Addresses tab to manage your shipping and billing addresses.", icon: Settings, link: "/customer/dashboard/addresses" },
  { q: "How do I write a review?", a: "Go to Reviews > Write Review. Select a product, rate it, and share your experience.", icon: FileText, link: "/customer/dashboard/reviews" },
]

const quickLinks = [
  { label: "My Orders", icon: ShoppingCart, href: "/customer/dashboard/orders", color: "bg-blue-100 text-blue-600" },
  { label: "Track Order", icon: Truck, href: "/customer/dashboard/tracking", color: "bg-emerald-100 text-emerald-600" },
  { label: "Wishlist", icon: Heart, href: "/customer/dashboard/wishlist", color: "bg-pink-100 text-pink-600" },
  { label: "Chat", icon: MessageSquare, href: "/customer/dashboard/chat", color: "bg-violet-100 text-violet-600" },
]

export default function CustomerHelpPage() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [viewTicket, setViewTicket] = useState<Ticket | null>(null)
  const [ticketMessages, setTicketMessages] = useState<TicketMessage[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [replyContent, setReplyContent] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [faqOpen, setFaqOpen] = useState<number | null>(null)

  const [form, setForm] = useState({
    category: "general",
    priority: "medium",
    subject: "",
    description: "",
    orderId: "",
  })

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getMyTickets("limit=50") as any
      setTickets(res.data || res || [])
    } catch {
      setTickets([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchTickets() }, [fetchTickets])

  const handleCreate = async () => {
    if (!form.subject.trim() || !form.description.trim()) {
      toast("Subject and description are required", "error")
      return
    }
    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        category: form.category,
        priority: form.priority,
        subject: form.subject,
        description: form.description,
      }
      if (form.orderId) payload.order = Number(form.orderId)
      await api.createSupportTicket(payload)
      toast("Support ticket created", "success")
      setShowCreate(false)
      setForm({ category: "general", priority: "medium", subject: "", description: "", orderId: "" })
      fetchTickets()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create ticket", "error")
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewTicket = async (ticket: Ticket) => {
    setViewTicket(ticket)
    setMessagesLoading(true)
    setTicketMessages([])
    setReplyContent("")
    try {
      const res = await api.getSupportTicket(ticket.id) as any
      const data = res.data || res
      if (data.messages) {
        setTicketMessages(data.messages.map((m: any) => ({
          id: m.id,
          ticket_id: ticket.id,
          sender_id: m.sender,
          content: m.content,
          isInternal: m.isInternal || false,
          attachments: m.attachments || [],
          created_at: m.createdAt || m.created_at,
        })))
      }
    } catch {
      setTicketMessages([])
    } finally {
      setMessagesLoading(false)
    }
  }

  const handleSendReply = async () => {
    if (!replyContent.trim() || !viewTicket) return
    setSubmitting(true)
    try {
      await api.addTicketMessage(viewTicket.id, { content: replyContent.trim() })
      setReplyContent("")
      handleViewTicket(viewTicket)
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to send reply", "error")
    } finally {
      setSubmitting(false)
    }
  }

  const handleCloseTicket = async (ticketId: number) => {
    if (!confirm("Close this support ticket?")) return
    try {
      await api.closeSupportTicket(ticketId, { resolution: "Closed by customer" })
      toast("Ticket closed", "success")
      setViewTicket(null)
      fetchTickets()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to close ticket", "error")
    }
  }

  const getOpenCount = () => tickets.filter(t => ["open", "in_progress", "awaiting_response"].includes(t.status)).length
  const getResolvedCount = () => tickets.filter(t => ["resolved", "closed"].includes(t.status)).length

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Help Center</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Get support and find answers</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> New Ticket
        </Button>
      </div>

      {/* Hero card */}
      <Card className="border-0 bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg">
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Headphones className="size-6" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold">Need Help?</h2>
              <p className="mt-1 text-sm text-white/80">Our FSO team is here for you. Create a ticket or start a live chat.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/customer/dashboard/chat">
                  <Button className="rounded-xl bg-white text-primary hover:bg-white/90" size="sm">
                    <MessageSquare className="size-4" /> Live Chat
                  </Button>
                </Link>
                <Button className="rounded-xl bg-white/20 text-white hover:bg-white/30" size="sm" onClick={() => setShowCreate(true)}>
                  <Plus className="size-4" /> New Ticket
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick links */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Quick Links</h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {quickLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link key={link.label} to={link.href} className="flex flex-col items-center gap-2 rounded-xl p-3 transition-colors hover:bg-gray-50">
                  <div className={`flex size-10 items-center justify-center rounded-xl ${link.color}`}>
                    <Icon className="size-5" />
                  </div>
                  <span className="text-[11px] font-medium text-gray-600 text-center">{link.label}</span>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* My Tickets */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-900">My Support Tickets</h3>
            <div className="flex gap-3 text-[11px] text-gray-500">
              <span>{getOpenCount()} open</span>
              <span>{getResolvedCount()} resolved</span>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-8"><div className="size-6 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <Headphones className="mb-2 size-8 text-gray-300" />
              <p className="text-sm text-gray-500">No support tickets yet</p>
              <p className="text-xs text-gray-400">Create a ticket if you need help</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tickets.slice(0, 10).map((ticket) => {
                const cat = CATEGORIES.find(c => c.value === ticket.category)
                const CatIcon = cat?.icon || Headphones
                return (
                  <button key={ticket.id} onClick={() => handleViewTicket(ticket)} className="w-full text-left rounded-xl border border-gray-100 p-3 transition-all hover:bg-gray-50 hover:border-gray-200">
                    <div className="flex items-start gap-3">
                      <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${cat?.color || "bg-gray-100 text-gray-600"}`}>
                        <CatIcon className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-gray-400">{ticket.ticketNumber}</span>
                          <StatusBadge status={ticket.status} />
                        </div>
                        <p className="text-sm font-medium text-gray-900 truncate mt-0.5">{ticket.subject}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">{formatDateTime(ticket.created_at)}</p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-gray-300 mt-2" />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* FAQs */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Frequently Asked Questions</h3>
          <div className="space-y-2">
            {faqItems.map((faq, i) => {
              const Icon = faq.icon
              const isOpen = faqOpen === i
              return (
                <div key={i} className="rounded-xl border border-gray-100 overflow-hidden">
                  <button onClick={() => setFaqOpen(isOpen ? null : i)} className="w-full flex items-center gap-3 p-3 text-left transition-colors hover:bg-gray-50">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                      <Icon className="size-4" />
                    </div>
                    <p className="flex-1 text-sm font-medium text-gray-900">{faq.q}</p>
                    {isOpen ? <ChevronUp className="size-4 shrink-0 text-gray-400" /> : <ChevronDown className="size-4 shrink-0 text-gray-400" />}
                  </button>
                  {isOpen && (
                    <div className="px-3 pb-3 pl-14">
                      <p className="text-xs text-gray-500">{faq.a}</p>
                      <Link to={faq.link} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                        Go to page <ChevronRight className="size-3" />
                      </Link>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Contact info */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Contact Us</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-green-100 text-green-600"><Phone className="size-4" /></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Phone</p>
                <p className="text-xs text-gray-400">+91 1800-123-4567 (Toll Free)</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-blue-100 text-blue-600"><Mail className="size-4" /></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Email</p>
                <p className="text-xs text-gray-400">support@saleshub.com</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Create Ticket Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Support Ticket" size="lg">
        <div className="space-y-4">
          <div>
            <label className={LABEL}>Category *</label>
            <div className="grid grid-cols-4 gap-2">
              {CATEGORIES.map(cat => {
                const Icon = cat.icon
                return (
                  <button key={cat.value} type="button" onClick={() => setForm({ ...form, category: cat.value })} className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-medium transition-all ${form.category === cat.value ? "border-primary bg-primary/5 text-primary" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                    <Icon className="size-4" />
                    {cat.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Priority</label>
              <select className={INPUT} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>Order ID (optional)</label>
              <Input className={INPUT} placeholder="e.g. 1234" value={form.orderId} onChange={(e) => setForm({ ...form, orderId: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={LABEL}>Subject *</label>
            <Input className={INPUT} placeholder="Brief summary of your issue" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Description *</label>
            <textarea className={INPUT + " min-h-[100px] resize-y"} placeholder="Please describe your issue in detail..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleCreate} disabled={submitting}>
              {submitting ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : "Create Ticket"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* View Ticket Modal */}
      <Modal open={!!viewTicket} onClose={() => setViewTicket(null)} title={viewTicket ? `${viewTicket.ticketNumber} - ${viewTicket.subject}` : ""} size="lg">
        {viewTicket && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={viewTicket.status} />
              <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 capitalize">{viewTicket.priority} priority</span>
              <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 capitalize">{viewTicket.category}</span>
            </div>

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-sm text-gray-700">{viewTicket.description}</p>
            </div>

            {/* Messages */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Conversation</h4>
              {messagesLoading ? (
                <div className="flex justify-center py-4"><div className="size-5 animate-spin rounded-full border-3 border-primary border-t-transparent" /></div>
              ) : ticketMessages.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-4">No messages yet</p>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {ticketMessages.map(msg => {
                    const isOwn = msg.sender_id === Number(localStorage.getItem("userId")) || msg.sender_id === viewTicket.user_id
                    return (
                      <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${isOwn ? "bg-primary text-white" : "bg-white border border-gray-100 shadow-sm"}`}>
                          {!isOwn && <p className="text-[10px] font-medium text-gray-400 mb-1">{msg.senderName || "Support"}</p>}
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          <p className={`text-[10px] mt-1 ${isOwn ? "text-white/60" : "text-gray-300"}`}>{formatDateTime(msg.created_at)}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Reply input */}
            {["open", "in_progress", "awaiting_response"].includes(viewTicket.status) && (
              <div className="flex gap-2">
                <Input className="flex-1" placeholder="Type a reply..." value={replyContent} onChange={(e) => setReplyContent(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSendReply()} />
                <Button size="icon" onClick={handleSendReply} disabled={!replyContent.trim() || submitting}><Send className="size-4" /></Button>
              </div>
            )}

            {viewTicket.status !== "closed" && (
              <Button variant="outline" className="w-full" onClick={() => handleCloseTicket(viewTicket.id)}>Close Ticket</Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
