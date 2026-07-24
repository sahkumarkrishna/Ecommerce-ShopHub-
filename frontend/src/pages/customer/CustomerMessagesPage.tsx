import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import { MessageSquare, Bell, BellOff, CheckCheck, Package, ShoppingCart, AlertCircle, Info } from "lucide-react"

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

const typeColors: Record<string, string> = {
  order: "bg-blue-100 text-blue-600",
  shipping: "bg-purple-100 text-purple-600",
  delivery: "bg-emerald-100 text-emerald-600",
  payment: "bg-amber-100 text-amber-600",
  promo: "bg-pink-100 text-pink-600",
  refund: "bg-orange-100 text-orange-600",
}

export default function CustomerMessagesPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await api.get<{ data: Notification[] }>("/notifications")
        setNotifications(res.data as any)
      } catch {
        setNotifications(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetchNotifications()
  }, [])

  const unreadCount = notifications.filter((n) => !n.isRead).length
  const filtered = filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications

  const markAsRead = async (id: number) => {
    try {
      await api.put(`/notifications/${id}/read`)
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n))
    } catch {
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, isRead: true } : n))
    }
  }

  const markAllRead = async () => {
    try {
      await api.put("/notifications/read-all")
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Messages</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}` : "All caught up!"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={markAllRead} disabled={unreadCount === 0} className="flex-1 sm:flex-none">
            <CheckCheck className="size-4" /> Mark All Read
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>
          <Bell className="size-3.5" /> All ({notifications.length})
        </Button>
        <Button size="sm" variant={filter === "unread" ? "default" : "outline"} onClick={() => setFilter("unread")}>
          <BellOff className="size-3.5" /> Unread ({unreadCount})
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <MessageSquare className="mb-3 size-10 text-gray-300" />
            <p className="text-sm text-muted-foreground">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((notif) => {
            const Icon = typeIcons[notif.type] || Bell
            const color = typeColors[notif.type] || "bg-gray-100 text-gray-600"
            return (
              <Card
                key={notif.id}
                className={`border-0 shadow-sm transition-colors hover:bg-gray-50/50 cursor-pointer ${!notif.isRead ? "bg-primary/[0.02] border-l-2 border-l-primary" : ""}`}
                onClick={() => !notif.isRead && markAsRead(notif.id)}
              >
                <CardContent className="p-3 sm:p-4">
                  <div className="flex gap-3">
                    <div className={`flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9 ${color}`}>
                      <Icon className="size-3.5 sm:size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                        <p className={`text-sm ${!notif.isRead ? "font-semibold" : "font-medium"}`}>{notif.title}</p>
                        <p className="text-[10px] text-muted-foreground sm:text-xs">{formatDateTime(notif.created_at)}</p>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{notif.message}</p>
                    </div>
                    {!notif.isRead && (
                      <div className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
