import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatCurrency, formatDateTime } from "@/components/dashboard/StatusBadge"
import StatusBadge from "@/components/dashboard/StatusBadge"
import { Clock, ShoppingCart, Package, CreditCard, LogIn, AlertCircle } from "lucide-react"

interface ActivityItem {
  id: number
  type: string
  title: string
  message: string
  created_at: string
  amount?: number
  status?: string
}

const FALLBACK: ActivityItem[] = [
  { id: 1, type: "order", title: "Order Placed", message: "Order #ORD-4001 for Wireless Earbuds Pro", created_at: "2026-07-20T14:30:00", amount: 4999, status: "delivered" },
  { id: 2, type: "payment", title: "Payment Received", message: "Payment of ₹4,999 for Order #ORD-4001", created_at: "2026-07-20T14:31:00", amount: 4999, status: "paid" },
  { id: 3, type: "order", title: "Order Shipped", message: "Order #ORD-4002 has been shipped via BlueDart", created_at: "2026-07-19T10:15:00", status: "shipped" },
  { id: 4, type: "order", title: "Order Placed", message: "Order #ORD-4002 for Smart Watch X1", created_at: "2026-07-18T09:00:00", amount: 14999, status: "processing" },
  { id: 5, type: "auth", title: "Login", message: "Logged in from Chrome on Windows", created_at: "2026-07-18T08:55:00" },
  { id: 6, type: "order", title: "Order Delivered", message: "Order #ORD-4000 delivered successfully", created_at: "2026-07-17T16:00:00", status: "delivered" },
  { id: 7, type: "refund", title: "Refund Processed", message: "Refund of ₹2,499 for Order #ORD-3998", created_at: "2026-07-15T11:30:00", amount: 2499, status: "refunded" },
]

const typeIcons: Record<string, typeof ShoppingCart> = {
  order: ShoppingCart,
  payment: CreditCard,
  auth: LogIn,
  refund: AlertCircle,
  product: Package,
}

const typeColors: Record<string, string> = {
  order: "bg-blue-100 text-blue-600",
  payment: "bg-emerald-100 text-emerald-600",
  auth: "bg-gray-100 text-gray-600",
  refund: "bg-amber-100 text-amber-600",
  product: "bg-violet-100 text-violet-600",
}

export default function CustomerActivityPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchActivity() {
      try {
        const res = await api.get<{ data: ActivityItem[] }>("/notifications")
        setActivities(res.data as any)
      } catch {
        setActivities(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetchActivity()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Activity</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Your recent account activity and order history</p>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Clock className="size-4 text-primary" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-0">
            {activities.map((activity, i) => {
              const Icon = typeIcons[activity.type] || Clock
              const color = typeColors[activity.type] || "bg-gray-100 text-gray-600"
              return (
                <div key={activity.id} className="flex gap-3 sm:gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9 ${color}`}>
                      <Icon className="size-3.5 sm:size-4" />
                    </div>
                    {i < activities.length - 1 && <div className="mt-1 w-px flex-1 bg-gray-200" />}
                  </div>
                  <div className="min-w-0 flex-1 pb-4">
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <p className="text-[10px] text-muted-foreground sm:text-xs">{formatDateTime(activity.created_at)}</p>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{activity.message}</p>
                    <div className="mt-1 flex items-center gap-2">
                      {activity.amount && <span className="text-xs font-semibold">{formatCurrency(activity.amount)}</span>}
                      {activity.status && <StatusBadge status={activity.status} />}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
