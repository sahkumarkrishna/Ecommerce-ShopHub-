import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import {
  Bell, BellOff, CheckCheck, Package,
  ShoppingCart, AlertCircle, Info, Inbox, Clock, Filter,
} from "lucide-react"

interface Notification {
  id: number
  type: string
  title: string
  message: string
  isRead: boolean
  readAt?: string
  created_at: string
  link?: string
}

const FALLBACK: Notification[] = [
  { id: 1, type: "order", title: "Order Confirmed", message: "Your order #ORD-4001 has been confirmed and is being processed.", isRead: false, created_at: "2026-07-23T10:30:00" },
  { id: 2, type: "shipping", title: "Order Shipped", message: "Your order #ORD-4002 has been shipped via BlueDart. Tracking: BD123456789", isRead: false, created_at: "2026-07-22T14:15:00" },
  { id: 3, type: "delivery", title: "Order Delivered", message: "Your order #ORD-4000 has been delivered successfully. Rate your experience!", isRead: true, readAt: "2026-07-21T16:30:00", created_at: "2026-07-21T16:00:00" },
  { id: 4, type: "payment", title: "Payment Reminder", message: "Payment of ₹8,499 is pending for order #ORD-4004. Please complete payment.", isRead: true, readAt: "2026-07-20T09:00:00", created_at: "2026-07-20T09:00:00" },
  { id: 5, type: "promo", title: "New Deals Available!", message: "Check out our latest electronics deals with up to 40% off.", isRead: true, readAt: "2026-07-19T12:00:00", created_at: "2026-07-19T12:00:00" },
  { id: 6, type: "refund", title: "Refund Processed", message: "Your refund of ₹2,499 for order #ORD-3998 has been processed.", isRead: true, readAt: "2026-07-18T11:30:00", created_at: "2026-07-18T11:30:00" },
]

const typeIcons: Record<string, typeof Package> = {
  order: ShoppingCart,
  shipping: Package,
  delivery: Package,
  payment: AlertCircle,
  promo: Info,
  refund: AlertCircle,
}

const typeBorderColors: Record<string, string> = {
  order: "border-l-blue-500",
  shipping: "border-l-purple-500",
  delivery: "border-l-emerald-500",
  payment: "border-l-amber-500",
  promo: "border-l-pink-500",
  refund: "border-l-orange-500",
}

const typeGradientBg: Record<string, string> = {
  order: "bg-gradient-to-br from-blue-500 to-blue-600",
  shipping: "bg-gradient-to-br from-purple-500 to-purple-600",
  delivery: "bg-gradient-to-br from-emerald-500 to-emerald-600",
  payment: "bg-gradient-to-br from-amber-500 to-amber-600",
  promo: "bg-gradient-to-br from-pink-500 to-pink-600",
  refund: "bg-gradient-to-br from-orange-500 to-orange-600",
}

function groupByDate(items: Notification[]): { label: string; dateKey: string; items: Notification[] }[] {
  const now = new Date()
  const todayStr = now.toISOString().slice(0, 10)
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().slice(0, 10)

  const groups: Record<string, Notification[]> = {}
  for (const n of items) {
    const d = new Date(n.created_at).toISOString().slice(0, 10)
    const key = d === todayStr ? "Today" : d === yesterdayStr ? "Yesterday" : "Earlier"
    if (!groups[key]) groups[key] = []
    groups[key].push(n)
  }

  const order = ["Today", "Yesterday", "Earlier"]
  return order.filter((k) => groups[k]).map((k) => ({
    label: k,
    dateKey: k,
    items: groups[k],
  }))
}

export default function CustomerMessagesPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await api.get<{ data: Notification[] }>("/customer/notifications")
        const list = (res as any)?.data || res || []
        setNotifications(Array.isArray(list) ? list : [])
      } catch {
        setNotifications(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetchNotifications()
  }, [])

  const unreadCount = notifications.filter((n) => !n.isRead).length
  const readTodayCount = notifications.filter((n) => {
    if (!n.readAt) return false
    return new Date(n.readAt).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10)
  }).length
  const filtered = filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications
  const groups = groupByDate(filtered)

  const markAsRead = async (id: number) => {
    try {
      await api.put(`/customer/notifications/${id}/read`)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    } catch {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
    }
  }

  const markAllRead = async () => {
    try {
      await api.put("/customer/notifications/read-all")
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      toast("All notifications marked as read", "success")
    } catch {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Messages</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "All caught up!"}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={markAllRead} disabled={unreadCount === 0} className="flex-1 sm:flex-none">
          <CheckCheck className="size-4" /> Mark All Read
        </Button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-3 sm:p-4 bg-gradient-to-br from-blue-500/10 via-blue-400/5 to-transparent">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white">
                <Bell className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground sm:text-xs">Total</p>
                <p className="text-lg font-bold sm:text-xl">{notifications.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-3 sm:p-4 bg-gradient-to-br from-rose-500/10 via-rose-400/5 to-transparent">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-rose-600 text-white">
                <BellOff className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground sm:text-xs">Unread</p>
                <p className="text-lg font-bold sm:text-xl">{unreadCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-3 sm:p-4 bg-gradient-to-br from-emerald-500/10 via-emerald-400/5 to-transparent">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
                <CheckCheck className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground sm:text-xs">Read Today</p>
                <p className="text-lg font-bold sm:text-xl">{readTodayCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter("all")}
          className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all sm:text-sm ${
            filter === "all"
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          <Filter className="size-3.5" />
          All
          <span
            className={`inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
              filter === "all"
                ? "bg-primary-foreground/20 text-primary-foreground"
                : "bg-foreground/10 text-foreground"
            }`}
          >
            {notifications.length}
          </span>
        </button>

        <button
          onClick={() => setFilter("unread")}
          className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all sm:text-sm ${
            filter === "unread"
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
              : "bg-muted text-muted-foreground hover:bg-muted/80"
          }`}
        >
          <BellOff className="size-3.5" />
          Unread
          <span
            className={`inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
              filter === "unread"
                ? "bg-primary-foreground/20 text-primary-foreground"
                : "bg-foreground/10 text-foreground"
            }`}
          >
            {unreadCount}
          </span>
        </button>
      </div>

      {/* Notifications */}
      {filtered.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-muted/80 to-muted/40">
              {filter === "unread" ? (
                <CheckCheck className="size-8 text-emerald-500" />
              ) : (
                <Inbox className="size-8 text-muted-foreground/50" />
              )}
            </div>
            <p className="text-sm font-semibold sm:text-base">
              {filter === "unread" ? "All caught up!" : "No notifications yet"}
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground sm:text-sm">
              {filter === "unread"
                ? "You have read all your notifications. New ones will appear here."
                : "When you place orders or get updates, they will show up here."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.dateKey} className="space-y-2">
              {/* Group Header */}
              <div className="flex items-center gap-2 px-1">
                <Clock className="size-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-muted-foreground sm:text-sm">{group.label}</span>
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                  {group.items.length}
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              {/* Group Items */}
              <div className="space-y-2">
                {group.items.map((notif) => {
                  const Icon = typeIcons[notif.type] || Bell
                  const borderColor = typeBorderColors[notif.type] || "border-l-gray-400"
                  const gradientBg = typeGradientBg[notif.type] || "bg-gradient-to-br from-gray-500 to-gray-600"

                  return (
                    <Card
                      key={notif.id}
                      className={`group relative overflow-hidden border-0 shadow-sm transition-all duration-200 hover:shadow-md cursor-pointer border-l-[3px] ${borderColor} ${
                        !notif.isRead ? "bg-primary/[0.02]" : "bg-card"
                      }`}
                      onClick={() => !notif.isRead && markAsRead(notif.id)}
                    >
                      {/* Mobile swipe hint */}
                      <div className="absolute inset-y-0 right-0 flex w-8 items-center justify-center opacity-0 transition-opacity group-hover:opacity-100 sm:hidden">
                        <div className="size-1 rounded-full bg-muted-foreground/30" />
                      </div>

                      <CardContent className="p-3 sm:p-4">
                        <div className="flex gap-3">
                          {/* Icon */}
                          <div className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${gradientBg} sm:size-10`}>
                            <Icon className="size-4 sm:size-4.5" />
                          </div>

                          {/* Content */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                              <div className="flex items-center gap-2">
                                <p className={`text-sm ${!notif.isRead ? "font-semibold" : "font-medium"}`}>
                                  {notif.title}
                                </p>
                                {!notif.isRead && (
                                  <span className="relative flex size-2">
                                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-muted-foreground sm:text-xs">{formatDateTime(notif.created_at)}</p>
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2 sm:text-sm">{notif.message}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
