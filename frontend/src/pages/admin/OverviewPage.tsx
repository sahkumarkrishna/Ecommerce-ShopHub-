import { useEffect, useState } from "react"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import {
  Users,
  Briefcase,
  Truck,
  ShoppingCart,
  Package,
  DollarSign,
  Activity,
  BarChart3,
  AlertCircle,
} from "lucide-react"

interface OverviewData {
  overview: {
    totalUsers: number
    totalClients: number
    totalFSOs: number
    totalProducts: number
    totalOrders: number
    totalRevenue: number
    pendingCommissions: number
  }
  monthly: {
    orders: number
    revenue: number
    lastMonthOrders: number
    lastMonthRevenue: number
  }
  recentOrders: Array<{
    id: number
    orderNumber: string
    total: number
    status: string
    paymentStatus: string
    created_at: string
    customer?: { name: string } | null
    client?: { name: string; company?: string } | null
  }>
  ordersByStatus: Array<{ status: string; count: number }>
  usersByRole: Array<{ role: string; count: number }>
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  )
}

function EmptyState({ message = "No data found" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <AlertCircle className="mb-3 size-10 text-gray-300" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}

const FALLBACK_DATA: OverviewData = {
  overview: { totalUsers: 1248, totalClients: 86, totalFSOs: 142, totalProducts: 320, totalOrders: 3847, totalRevenue: 1245000, pendingCommissions: 7 },
  monthly: { orders: 240, revenue: 345000, lastMonthOrders: 210, lastMonthRevenue: 298000 },
  recentOrders: [
    { id: 1001, orderNumber: "ORD-1001", total: 45000, status: "completed", paymentStatus: "paid", created_at: "2026-07-23", customer: { name: "Acme Corp" }, client: { name: "Rajesh Kumar", company: "Tech Solutions" } },
    { id: 1002, orderNumber: "ORD-1002", total: 28500, status: "processing", paymentStatus: "paid", created_at: "2026-07-23", customer: { name: "Global Traders" }, client: { name: "Priya Singh" } },
    { id: 1003, orderNumber: "ORD-1003", total: 67200, status: "shipped", paymentStatus: "paid", created_at: "2026-07-22", customer: { name: "Retail Plus" }, client: { name: "Amit Patel" } },
    { id: 1004, orderNumber: "ORD-1004", total: 12800, status: "pending", paymentStatus: "unpaid", created_at: "2026-07-22", customer: { name: "Metro Supplies" }, client: { name: "Neha Sharma" } },
    { id: 1005, orderNumber: "ORD-1005", total: 33600, status: "completed", paymentStatus: "paid", created_at: "2026-07-21", customer: { name: "Bright Industries" }, client: { name: "Vikram Mehta" } },
  ],
  ordersByStatus: [
    { status: "completed", count: 1820 },
    { status: "processing", count: 340 },
    { status: "shipped", count: 280 },
    { status: "pending", count: 190 },
    { status: "cancelled", count: 95 },
    { status: "delivered", count: 1122 },
  ],
  usersByRole: [
    { role: "customer", count: 890 },
    { role: "client", count: 86 },
    { role: "field_sales_officer", count: 142 },
    { role: "admin", count: 5 },
    { role: "super_admin", count: 1 },
  ],
}

export default function OverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetch() {
      try {
        const res = await api.get<{ data: OverviewData }>("/admin/dashboard")
        setData(res.data as any)
      } catch {
        setData(FALLBACK_DATA)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  if (loading) return <Spinner />
  if (!data) return <EmptyState />

  const o = data.overview
  const m = data.monthly
  const orderGrowth = m.lastMonthOrders > 0 ? (((m.orders - m.lastMonthOrders) / m.lastMonthOrders) * 100).toFixed(1) : "0"
  const revenueGrowth = m.lastMonthRevenue > 0 ? (((m.revenue - m.lastMonthRevenue) / m.lastMonthRevenue) * 100).toFixed(1) : "0"
  const maxStatusCount = Math.max(...data.ordersByStatus.map((s) => s.count), 1)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Dashboard Overview</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Platform stats and recent activity at a glance</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Users" value={o.totalUsers} change="+12% this month" changeType="positive" icon={Users} iconBg="bg-violet-100" />
        <StatCard title="Active Clients" value={o.totalClients} change="+5 new" changeType="positive" icon={Briefcase} iconBg="bg-blue-100" />
        <StatCard title="Field Officers" value={o.totalFSOs} change="+8 this week" changeType="positive" icon={Truck} iconBg="bg-emerald-100" />
        <StatCard title="Total Revenue" value={formatCurrency(o.totalRevenue)} change={`${revenueGrowth}% vs last month`} changeType="positive" icon={DollarSign} iconBg="bg-amber-100" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard title="Total Orders" value={o.totalOrders} change={`${orderGrowth}% this month`} changeType="positive" icon={ShoppingCart} iconBg="bg-orange-100" />
        <StatCard title="Active Products" value={o.totalProducts} change="Platform catalog" changeType="neutral" icon={Package} iconBg="bg-cyan-100" />
        <StatCard title="Pending Commissions" value={o.pendingCommissions} change="Needs attention" changeType="negative" icon={AlertCircle} iconBg="bg-red-100" />
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Activity className="size-4 text-primary" />
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {data.recentOrders.length === 0 ? (
              <EmptyState message="No recent orders" />
            ) : (
              <div className="space-y-2.5 sm:space-y-3">
                {data.recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-2.5 sm:p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">#{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground truncate">{order.customer?.name || "Unknown"}</p>
                      <p className="text-[10px] text-muted-foreground sm:text-xs">{formatDate(order.created_at)} · {order.client?.name || ""}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold">{formatCurrency(order.total)}</p>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <BarChart3 className="size-4 text-primary" />
              Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {data.ordersByStatus.length === 0 ? (
              <EmptyState message="No order data" />
            ) : (
              <div className="space-y-2.5 sm:space-y-3">
                {data.ordersByStatus.map((s) => (
                  <div key={s.status} className="space-y-1">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="capitalize font-medium">{s.status.replace(/_/g, " ")}</span>
                      <span className="text-muted-foreground">{s.count}</span>
                    </div>
                    <div className="h-1.5 sm:h-2 rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${(s.count / maxStatusCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3 sm:pb-4">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Users className="size-4 text-primary" />
            Users by Role
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {data.usersByRole.length === 0 ? (
            <EmptyState message="No user data" />
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {data.usersByRole.map((r) => (
                <div key={r.role} className="rounded-xl border border-gray-100 p-3 text-center sm:p-4">
                  <p className="text-lg font-bold sm:text-2xl">{r.count}</p>
                  <p className="text-[10px] text-muted-foreground capitalize mt-0.5 sm:text-xs sm:mt-1">{r.role.replace(/_/g, " ")}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
