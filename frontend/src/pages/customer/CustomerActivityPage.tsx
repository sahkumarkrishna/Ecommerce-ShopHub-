import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatCurrency, formatDateTime } from "@/components/dashboard/StatusBadge"
import StatusBadge from "@/components/dashboard/StatusBadge"
import { Clock, ShoppingCart, Package, CreditCard, LogIn, AlertCircle, Filter, TrendingUp, Eye } from "lucide-react"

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

const typeGradients: Record<string, string> = {
  order: "from-blue-500/5 to-transparent",
  payment: "from-emerald-500/5 to-transparent",
  auth: "from-gray-400/5 to-transparent",
  refund: "from-amber-500/5 to-transparent",
  product: "from-violet-500/5 to-transparent",
}

const filterTabs = [
  { key: "all", label: "All", icon: Eye },
  { key: "order", label: "Orders", icon: ShoppingCart },
  { key: "payment", label: "Payments", icon: CreditCard },
  { key: "other", label: "Other", icon: Filter },
] as const

type FilterKey = (typeof filterTabs)[number]["key"]

function matchesFilter(activity: ActivityItem, filter: FilterKey): boolean {
  if (filter === "all") return true
  if (filter === "other") return activity.type !== "order" && activity.type !== "payment"
  return activity.type === filter
}

export default function CustomerActivityPage() {
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all")

  useEffect(() => {
    async function fetchActivity() {
      try {
        const res = await api.get<{ data: ActivityItem[] }>("/customer/activity")
        const list = (res as any)?.data || res || []
        setActivities(Array.isArray(list) ? list : [])
      } catch {
        setActivities(FALLBACK)
      } finally {
        setLoading(false)
      }
    }
    fetchActivity()
  }, [])

  const filtered = activities.filter((a) => matchesFilter(a, activeFilter))
  const orderCount = activities.filter((a) => a.type === "order").length
  const paymentCount = activities.filter((a) => a.type === "payment").length
  const refundCount = activities.filter((a) => a.type === "refund").length

  const stats = [
    { label: "Total Activities", value: activities.length, icon: TrendingUp, gradient: "from-blue-600 to-indigo-600" },
    { label: "Orders", value: orderCount, icon: ShoppingCart, gradient: "from-blue-500 to-cyan-500" },
    { label: "Payments", value: paymentCount, icon: CreditCard, gradient: "from-emerald-500 to-teal-500" },
    { label: "Refunds", value: refundCount, icon: AlertCircle, gradient: "from-amber-500 to-orange-500" },
  ]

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

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="relative overflow-hidden border-0 shadow-sm">
            <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-[0.07]`} />
            <CardContent className="relative p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">{s.label}</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{s.value}</p>
                </div>
                <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${s.gradient} text-white shadow-md sm:size-12`}>
                  <s.icon className="size-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveFilter(tab.key)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all sm:text-sm ${
              activeFilter === tab.key
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            <tab.icon className="size-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Clock className="size-4 text-primary" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-muted">
                <Filter className="size-7 text-muted-foreground" />
              </div>
              <p className="mt-4 text-sm font-medium">No activities found</p>
              <p className="mt-1 text-xs text-muted-foreground">Try adjusting your filter to see more results</p>
            </div>
          ) : (
            <div className="space-y-0">
              {filtered.map((activity, i) => {
                const Icon = typeIcons[activity.type] || Clock
                const color = typeColors[activity.type] || "bg-gray-100 text-gray-600"
                const gradient = typeGradients[activity.type] || "from-gray-400/5 to-transparent"
                return (
                  <div key={activity.id} className="flex gap-3 sm:gap-4">
                    <div className="flex flex-col items-center">
                      <div className="relative flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9">
                        <div className={`absolute inset-0 rounded-full ${color}`} />
                        <Icon className="relative size-3.5 sm:size-4" />
                      </div>
                      {i < filtered.length - 1 && (
                        <div className={`mt-1 w-px flex-1 bg-gradient-to-b ${gradient} from-gray-300 to-transparent`} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pb-4">
                      <div className={`rounded-xl bg-gradient-to-r ${gradient} p-3 sm:p-3.5`}>
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-sm font-medium">{activity.title}</p>
                          <p className="text-[10px] text-muted-foreground sm:text-xs">{formatDateTime(activity.created_at)}</p>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{activity.message}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {activity.amount != null && (
                            <span className="inline-flex items-center rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                              {formatCurrency(activity.amount)}
                            </span>
                          )}
                          {activity.status && <StatusBadge status={activity.status} />}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
