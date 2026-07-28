import { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import {
  ShoppingCart, Users, Package, CreditCard, TrendingUp, ArrowRight,
  BarChart3, Clock, Truck, CheckCircle, XCircle, AlertTriangle,
} from "lucide-react"

interface DashboardData {
  orderStats: any
  customerStats: any
  productStats: any
  commissionStats: any
  recentOrders: any[]
}

const FALLBACK: DashboardData = {
  orderStats: { overview: { totalOrders: 0, totalRevenue: 0, pendingOrders: 0, deliveredOrders: 0, shippedOrders: 0, cancelledOrders: 0 } },
  customerStats: { overview: { totalCustomers: 0, activeCustomers: 0 } },
  productStats: { overview: { totalProducts: 0, activeProducts: 0, lowStockCount: 0 } },
  commissionStats: { overview: { totalAmount: 0, pendingAmount: 0 } },
  recentOrders: [],
}

export default function ClientOverviewPage() {
  const [data, setData] = useState<DashboardData>(FALLBACK)
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const results = await Promise.allSettled([
        api.get("/orders/stats"),
        api.get("/customers/stats"),
        api.get("/products/stats"),
        api.get("/commissions/stats"),
        api.get("/orders?limit=5"),
      ])

      const d: DashboardData = { ...FALLBACK }

      if (results[0].status === "fulfilled") {
        const v = (results[0].value as any)?.data
        d.orderStats = v?.overview ? v : { overview: v }
      }
      if (results[1].status === "fulfilled") {
        const v = (results[1].value as any)?.data
        d.customerStats = v?.overview ? v : { overview: v }
      }
      if (results[2].status === "fulfilled") {
        const v = (results[2].value as any)?.data
        d.productStats = v?.overview ? v : { overview: v }
      }
      if (results[3].status === "fulfilled") {
        const v = (results[3].value as any)?.data
        d.commissionStats = v?.overview ? v : { overview: v }
      }
      if (results[4].status === "fulfilled") {
        d.recentOrders = ((results[4].value as any)?.data || []).slice(0, 5)
      }

      setData(d)
    } catch {
      // fallback
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const o = data.orderStats?.overview || {}
  const c = data.customerStats?.overview || {}
  const p = data.productStats?.overview || {}
  const comm = data.commissionStats?.overview || {}

  const stats = [
    { label: "Total Revenue", value: formatCurrency(o.totalRevenue || 0), icon: TrendingUp, gradient: "from-emerald-500 to-teal-600", change: null },
    { label: "Total Orders", value: o.totalOrders || 0, icon: ShoppingCart, gradient: "from-blue-500 to-indigo-600", change: null },
    { label: "Customers", value: c.totalCustomers || 0, icon: Users, gradient: "from-violet-500 to-purple-600", sub: `${c.activeCustomers || 0} active` },
    { label: "Products", value: p.totalProducts || 0, icon: Package, gradient: "from-amber-500 to-orange-600", sub: `${p.lowStockCount || 0} low stock` },
    { label: "Pending Payout", value: formatCurrency(comm.pendingAmount || 0), icon: CreditCard, gradient: "from-rose-500 to-pink-600", sub: `${comm.pendingCount || 0} commissions` },
    { label: "Avg Order Value", value: formatCurrency(o.avgOrderValue || 0), icon: BarChart3, gradient: "from-cyan-500 to-blue-600" },
  ]

  const orderBreakdown = [
    { label: "Pending", value: o.pendingOrders || 0, icon: Clock, color: "text-amber-500", bg: "bg-amber-50" },
    { label: "Shipped", value: o.shippedOrders || 0, icon: Truck, color: "text-blue-500", bg: "bg-blue-50" },
    { label: "Delivered", value: o.deliveredOrders || 0, icon: CheckCircle, color: "text-emerald-500", bg: "bg-emerald-50" },
    { label: "Cancelled", value: o.cancelledOrders || 0, icon: XCircle, color: "text-red-500", bg: "bg-red-50" },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Business Dashboard</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Your business performance at a glance</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.label} className="relative overflow-hidden border-0 shadow-sm transition-all hover:shadow-md group">
              <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-[0.04] group-hover:opacity-[0.08] transition-opacity`} />
              <CardContent className="relative p-4 sm:p-5">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">{s.label}</p>
                    <p className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{s.value}</p>
                    {s.sub && <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-xs">{s.sub}</p>}
                  </div>
                  <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${s.gradient} text-white shadow-md sm:size-12`}>
                    <Icon className="size-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Order Status Breakdown */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="size-4 text-primary" />
              Order Status
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2.5">
              {orderBreakdown.map((s) => {
                const Icon = s.icon
                const total = o.totalOrders || 1
                const pct = Math.round(((s.value as number) / total) * 100)
                return (
                  <div key={s.label} className="flex items-center gap-3">
                    <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${s.bg}`}>
                      <Icon className={`size-4 ${s.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-600">{s.label}</span>
                        <span className="text-xs font-bold">{s.value}</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                        <div className={`h-full rounded-full bg-gradient-to-r ${s.color === "text-amber-500" ? "from-amber-400 to-amber-500" : s.color === "text-blue-500" ? "from-blue-400 to-blue-500" : s.color === "text-emerald-500" ? "from-emerald-400 to-emerald-500" : "from-red-400 to-red-500"}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingCart className="size-4 text-primary" />
              Recent Orders
            </CardTitle>
            <Link to="/client/dashboard/orders">
              <Button variant="ghost" size="sm" className="text-xs gap-1">View All <ArrowRight className="size-3" /></Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-0">
            {data.recentOrders.length > 0 ? (
              <div className="space-y-2">
                {data.recentOrders.map((order: any) => (
                  <div key={order.id} className="flex items-center justify-between rounded-xl border border-gray-100 p-3 transition-colors hover:bg-gray-50/50">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{order.orderNumber}</p>
                      <p className="text-[10px] text-muted-foreground">{formatDate(order.created_at)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold">{formatCurrency(order.total)}</p>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <AlertTriangle className="mb-2 size-8 text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground">No orders yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Manage Products", icon: Package, href: "/client/dashboard/products", color: "bg-blue-50 text-blue-600 hover:bg-blue-100" },
              { label: "View Orders", icon: ShoppingCart, href: "/client/dashboard/orders", color: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" },
              { label: "Customers", icon: Users, href: "/client/dashboard/customers", color: "bg-violet-50 text-violet-600 hover:bg-violet-100" },
              { label: "Commissions", icon: CreditCard, href: "/client/dashboard/commissions", color: "bg-amber-50 text-amber-600 hover:bg-amber-100" },
            ].map((action) => {
              const Icon = action.icon
              return (
                <Link key={action.label} to={action.href} className={`flex items-center gap-2.5 rounded-xl p-3 text-sm font-medium transition-all ${action.color}`}>
                  <Icon className="size-4" /> {action.label}
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
