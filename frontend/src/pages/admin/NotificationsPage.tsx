import { useEffect, useState, useCallback } from "react"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Bell, CheckCheck, Trash2, Eye, Send, ChevronDown, Info, AlertTriangle, CheckCircle, Settings, X, Search } from "lucide-react"

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  )
}

interface NotificationData {
  id: number
  title: string
  message: string
  type: string
  isRead?: boolean
  readAt?: string
  created_at: string
  recipient?: { name: string; email?: string; role?: string } | null
  sender?: { name: string; email?: string } | null
  link?: string
}

const TYPE_CONFIG: Record<string, { icon: typeof Bell; color: string; bg: string; label: string }> = {
  info: { icon: Info, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-950", label: "Info" },
  warning: { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-950", label: "Warning" },
  success: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-950", label: "Success" },
  system: { icon: Settings, color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-950", label: "System" },
  error: { icon: X, color: "text-rose-600", bg: "bg-rose-50 dark:bg-rose-950", label: "Error" },
  custom: { icon: Bell, color: "text-gray-600", bg: "bg-gray-50 dark:bg-gray-900", label: "Custom" },
}

const ALL_TYPES = ["all", "info", "warning", "success", "system", "error", "custom"]

const INPUT = "w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)

  const [typeFilter, setTypeFilter] = useState("all")
  const [readFilter, setReadFilter] = useState<"all" | "read" | "unread">("all")
  const [searchQuery, setSearchQuery] = useState("")

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: "", message: "", type: "custom", recipientIds: "" })
  const [sending, setSending] = useState(false)

  const [expandedId, setExpandedId] = useState<number | null>(null)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (typeFilter !== "all") params.set("type", typeFilter)
      if (readFilter === "read") params.set("isRead", "true")
      if (readFilter === "unread") params.set("isRead", "false")

      const res = await api.get<{ data: NotificationData[]; total: number; totalPages: number }>(`/admin/notifications?${params.toString()}`)
      setNotifications(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setNotifications([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, typeFilter, readFilter])

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await api.get<{ data: { unreadCount: number } }>("/notifications/unread-count")
      setUnreadCount(res.data?.unreadCount || 0)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchNotifications() }, [fetchNotifications])
  useEffect(() => { fetchUnreadCount() }, [fetchUnreadCount])

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.markNotificationAsRead(id)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch { /* ignore */ }
  }

  const handleMarkAllRead = async () => {
    try {
      await api.markAllRead()
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      setUnreadCount(0)
      toast("All notifications marked as read", "success")
    } catch {
      toast("Failed to mark all as read", "error")
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.deleteNotification(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
      setTotal(prev => prev - 1)
      toast("Notification deleted", "success")
    } catch {
      toast("Failed to delete notification", "error")
    }
  }

  const handleSend = async () => {
    if (!form.title.trim() || !form.message.trim()) { toast("Title and message are required", "error"); return }
    if (!form.recipientIds.trim()) { toast("Recipient IDs are required", "error"); return }
    setSending(true)
    try {
      const ids = form.recipientIds.split(",").map(id => Number(id.trim())).filter(Boolean)
      await api.sendAdminNotification({ title: form.title, message: form.message, type: form.type, recipients: ids })
      toast("Notification sent successfully", "success")
      setForm({ title: "", message: "", type: "custom", recipientIds: "" })
      setShowForm(false)
      fetchNotifications()
      fetchUnreadCount()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to send", "error")
    } finally {
      setSending(false)
    }
  }

  const filteredNotifications = notifications.filter(n => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (n.title || "").toLowerCase().includes(q) || (n.message || "").toLowerCase().includes(q) || (n.sender?.name || "").toLowerCase().includes(q)
  })

  const counts = {
    total: total,
    unread: notifications.filter(n => !n.isRead).length,
    read: notifications.filter(n => n.isRead).length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">Send and manage platform notifications</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleMarkAllRead} className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg hover:bg-muted transition-colors">
            <CheckCheck className="size-3.5" />
            Mark all read
          </button>
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-medium px-3 py-2 rounded-lg hover:bg-primary/90 transition-colors">
            <Send className="size-3.5" />
            Send Notification
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total", value: counts.total, color: "text-foreground" },
          { label: "Unread", value: unreadCount, color: "text-blue-600" },
          { label: "Read", value: counts.read, color: "text-emerald-600" },
        ].map((s, i) => (
          <Card key={i} className="border-0 shadow-sm">
            <CardContent className="p-3 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <span className={`text-lg font-bold ${s.color}`}>{s.value}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Compose Form */}
      {showForm && (
        <Card className="border-0 shadow-sm border-l-4 border-l-primary">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Send className="size-4 text-primary" /> Compose Notification
              </CardTitle>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted transition-colors">
                <X className="size-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">Title *</label>
                  <input className={INPUT} placeholder="Notification title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Type</label>
                    <select className={INPUT} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                      {["custom", "info", "warning", "success", "system"].map(t => (
                        <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Recipients *</label>
                    <input className={INPUT} placeholder="1, 2, 3" value={form.recipientIds} onChange={e => setForm({ ...form, recipientIds: e.target.value })} />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Message *</label>
                <textarea className={INPUT + " min-h-[72px] resize-y"} placeholder="Notification message..." value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowForm(false)} className="text-xs font-medium text-muted-foreground px-3 py-1.5 rounded-lg hover:bg-muted transition-colors">Cancel</button>
                <button onClick={handleSend} disabled={sending} className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-medium px-4 py-1.5 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
                  {sending ? <div className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Send className="size-3.5" />}
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-3">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input className={INPUT + " pl-8"} placeholder="Search notifications..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            </div>
            {/* Type filter */}
            <div className="flex gap-1 bg-muted/50 p-1 rounded-lg overflow-x-auto flex-shrink-0">
              {ALL_TYPES.map(t => (
                <button key={t} onClick={() => { setTypeFilter(t); setPage(1) }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all whitespace-nowrap ${typeFilter === t ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {t === "all" ? "All" : t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
            {/* Read filter */}
            <div className="flex gap-1 bg-muted/50 p-1 rounded-lg flex-shrink-0">
              {(["all", "unread", "read"] as const).map(r => (
                <button key={r} onClick={() => { setReadFilter(r); setPage(1) }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all whitespace-nowrap ${readFilter === r ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification List */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {loading ? (
            <div className="py-20"><Spinner /></div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="p-3 rounded-full bg-muted/50 mb-3"><Bell className="size-6 text-muted-foreground" /></div>
              <p className="text-sm font-medium text-muted-foreground">No notifications found</p>
              <p className="text-xs text-muted-foreground mt-1">Try changing your filters or send a new notification</p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredNotifications.map(n => {
                const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.custom
                const Icon = config.icon
                const isExpanded = expandedId === n.id
                return (
                  <div key={n.id} className={`transition-colors hover:bg-muted/20 ${!n.isRead ? "bg-blue-50/30 dark:bg-blue-950/10" : ""}`}>
                    <div className="flex items-start gap-3 p-4 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : n.id)}>
                      {/* Unread dot + Type icon */}
                      <div className="flex-shrink-0 mt-0.5 relative">
                        {!n.isRead && <span className="absolute -top-0.5 -left-0.5 size-2 rounded-full bg-blue-500" />}
                        <div className={`p-1.5 rounded-lg ${config.bg}`}>
                          <Icon className={`size-3.5 ${config.color}`} />
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <h4 className={`text-sm truncate ${!n.isRead ? "font-semibold" : "font-medium"}`}>{n.title}</h4>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${config.bg} ${config.color}`}>
                            {config.label}
                          </span>
                          {!n.isRead && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 font-medium">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{n.message}</p>

                        {/* Meta row */}
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                          <span>{formatDateTime(n.created_at)}</span>
                          {n.sender && (
                            <span className="flex items-center gap-1">
                              <span className="text-muted-foreground/60">from</span>
                              {n.sender.name}
                            </span>
                          )}
                          {n.recipient && (
                            <span className="flex items-center gap-1">
                              <span className="text-muted-foreground/60">to</span>
                              {n.recipient.name}
                              {n.recipient.role && <span className="text-muted-foreground/60">({n.recipient.role})</span>}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                        {!n.isRead && (
                          <button onClick={() => handleMarkAsRead(n.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 transition-colors" title="Mark as read">
                            <Eye className="size-3.5" />
                          </button>
                        )}
                        <button onClick={() => handleDelete(n.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors" title="Delete">
                          <Trash2 className="size-3.5" />
                        </button>
                        <div className="p-1.5 text-muted-foreground/40">
                          <ChevronDown className={`size-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </div>
                      </div>
                    </div>

                    {/* Expanded Detail */}
                    {isExpanded && (
                      <div className="px-4 pb-4 ml-[44px]">
                        <div className="rounded-lg bg-muted/30 p-3 space-y-2">
                          <p className="text-xs leading-relaxed text-muted-foreground">{n.message}</p>
                          <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground pt-1 border-t border-muted/50">
                            <span><strong>ID:</strong> #{n.id}</span>
                            <span><strong>Type:</strong> {n.type}</span>
                            <span><strong>Created:</strong> {formatDateTime(n.created_at)}</span>
                            {n.readAt && <span><strong>Read at:</strong> {formatDateTime(n.readAt)}</span>}
                            {n.sender?.email && <span><strong>Sender email:</strong> {n.sender.email}</span>}
                            {n.recipient?.email && <span><strong>Recipient email:</strong> {n.recipient.email}</span>}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <span className="text-xs text-muted-foreground">
                Showing {((page - 1) * 20) + 1}–{Math.min(page * 20, total)} of {total}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(1)} disabled={page <= 1}
                  className="text-xs px-2.5 py-1.5 rounded-md border text-muted-foreground hover:bg-muted disabled:opacity-40 transition-colors">First</button>
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                  className="text-xs px-2.5 py-1.5 rounded-md border text-muted-foreground hover:bg-muted disabled:opacity-40 transition-colors">Prev</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
                  const p = start + i
                  if (p > totalPages) return null
                  return (
                    <button key={p} onClick={() => setPage(p)}
                      className={`text-xs w-8 h-8 rounded-md font-medium transition-colors ${p === page ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>
                      {p}
                    </button>
                  )
                })}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                  className="text-xs px-2.5 py-1.5 rounded-md border text-muted-foreground hover:bg-muted disabled:opacity-40 transition-colors">Next</button>
                <button onClick={() => setPage(totalPages)} disabled={page >= totalPages}
                  className="text-xs px-2.5 py-1.5 rounded-md border text-muted-foreground hover:bg-muted disabled:opacity-40 transition-colors">Last</button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
