import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import { Bell, BellOff, CheckCheck, Package, ShoppingCart, AlertCircle, Info, MessageSquare } from "lucide-react"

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
  { id: 1, type: "order", title: "New Order Assigned", message: "Order #ORD-4001 has been assigned to you.", isRead: false, created_at: "2026-07-23T10:30:00" },
  { id: 2, type: "commission", title: "Commission Approved", message: "Your commission of ₹750 for ORD-4000 has been approved.", isRead: false, created_at: "2026-07-22T14:15:00" },
  { id: 3, type: "lead", title: "New Lead Assigned", message: "A new lead 'Metro Supplies' has been assigned to you.", isRead: true, readAt: "2026-07-21T09:00:00", created_at: "2026-07-21T08:00:00" },
  { id: 4, type: "visit", title: "Visit Reminder", message: "You have a scheduled visit with Amit Kumar tomorrow.", isRead: true, created_at: "2026-07-20T18:00:00" },
]

const typeIcons: Record<string, typeof Package> = {
  order: ShoppingCart,
  commission: AlertCircle,
  lead: Info,
  visit: Package,
  system: Bell,
}

const typeColors: Record<string, string> = {
  order: "bg-blue-100 text-blue-600",
  commission: "bg-emerald-100 text-emerald-600",
  lead: "bg-violet-100 text-violet-600",
  visit: "bg-amber-100 text-amber-600",
  system: "bg-gray-100 text-gray-600",
}

export default function FSOMessagesPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "unread">("all")

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await api.get<{ data: Notification[] }>("/notifications?limit=50")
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
      toast("All marked as read", "success")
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Notifications</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{unreadCount > 0 ? `${unreadCount} unread` : "All caught up!"}</p>
        </div>
        <Button size="sm" variant="outline" onClick={markAllRead} disabled={unreadCount === 0} className="w-full sm:w-auto">
          <CheckCheck className="size-4" /> Mark All Read
        </Button>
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
            <p className="text-sm text-muted-foreground">{filter === "unread" ? "No unread notifications" : "No notifications yet"}</p>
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
                    {!notif.isRead && <div className="mt-1 size-2 shrink-0 rounded-full bg-primary" />}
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
