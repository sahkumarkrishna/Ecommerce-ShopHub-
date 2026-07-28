import { useEffect, useState } from "react"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { Link } from "react-router-dom"
import {
  Users,
  ShoppingCart,
  Package,
  DollarSign,
  Activity,
  BarChart3,
  AlertCircle,
  TrendingUp,
  CreditCard,
  Clock,
  ArrowRight,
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
    codPayments: { count: number; total: number }
    cardPayments: { count: number; total: number }
    totalPayments: { count: number; total: number }
    cancelledTotal: number
    totalCODAll: { count: number; total: number }
    totalCardAll: { count: number; total: number }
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

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-emerald-500",
  delivered: "bg-teal-500",
  processing: "bg-blue-500",
  shipped: "bg-indigo-500",
  pending: "bg-amber-500",
  confirmed: "bg-cyan-500",
  cancelled: "bg-rose-500",
  refunded: "bg-gray-400",
}

const ROLE_CONFIG: Record<string, { color: string; bg: string; iconBg: string; label: string }> = {
  customer: { color: "text-blue-600", bg: "bg-blue-600", iconBg: "bg-blue-50 dark:bg-blue-950", label: "Customers" },
  client: { color: "text-violet-600", bg: "bg-violet-600", iconBg: "bg-violet-50 dark:bg-violet-950", label: "Clients" },
  field_sales_officer: { color: "text-emerald-600", bg: "bg-emerald-600", iconBg: "bg-emerald-50 dark:bg-emerald-950", label: "FSOs" },
  admin: { color: "text-amber-600", bg: "bg-amber-600", iconBg: "bg-amber-50 dark:bg-amber-950", label: "Admins" },
  super_admin: { color: "text-rose-600", bg: "bg-rose-600", iconBg: "bg-rose-50 dark:bg-rose-950", label: "Super Admin" },
}

export default function OverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await api.get<{ data: OverviewData }>("/admin/dashboard")
        setData(res.data as any)
      } catch {
        setData(null)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  if (loading) return <Spinner />
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertCircle className="mb-3 size-10 text-gray-300" />
        <p className="text-sm text-muted-foreground">Failed to load dashboard data</p>
      </div>
    )
  }

  const o = data.overview
  const m = data.monthly
  const orderGrowth = m.lastMonthOrders > 0 ? ((m.orders - m.lastMonthOrders) / m.lastMonthOrders * 100) : 0
  const revenueGrowth = m.lastMonthRevenue > 0 ? ((m.revenue - m.lastMonthRevenue) / m.lastMonthRevenue * 100) : 0
  const totalOrderStatus = data.ordersByStatus.reduce((s, r) => s + r.count, 0)
  const totalUsersByRole = data.usersByRole.reduce((s, r) => s + r.count, 0)

  const primaryStats = [
    { title: "Total Revenue", value: formatCurrency(o.totalRevenue), sub: `${revenueGrowth >= 0 ? "+" : ""}${revenueGrowth.toFixed(1)}% vs last month`, subColor: revenueGrowth >= 0 ? "text-emerald-600" : "text-rose-600", icon: DollarSign, iconBg: "bg-emerald-50 dark:bg-emerald-950", iconColor: "text-emerald-600" },
    { title: "Total Orders", value: o.totalOrders.toLocaleString("en-IN"), sub: `${orderGrowth >= 0 ? "+" : ""}${orderGrowth.toFixed(1)}% this month`, subColor: orderGrowth >= 0 ? "text-emerald-600" : "text-rose-600", icon: ShoppingCart, iconBg: "bg-blue-50 dark:bg-blue-950", iconColor: "text-blue-600" },
    { title: "This Month Revenue", value: formatCurrency(m.revenue), sub: `${m.orders} orders placed`, subColor: "text-muted-foreground", icon: TrendingUp, iconBg: "bg-violet-50 dark:bg-violet-950", iconColor: "text-violet-600" },
    { title: "Total Users", value: o.totalUsers.toLocaleString("en-IN"), sub: `${o.totalClients} clients · ${o.totalFSOs} FSOs`, subColor: "text-muted-foreground", icon: Users, iconBg: "bg-amber-50 dark:bg-amber-950", iconColor: "text-amber-600" },
  ]

  const secondaryStats = [
    { title: "Active Products", value: o.totalProducts.toLocaleString("en-IN"), icon: Package, bg: "bg-cyan-50 dark:bg-cyan-950", iconColor: "text-cyan-600", link: "/super_admin/dashboard/products" },
    { title: "Pending Commissions", value: o.pendingCommissions.toLocaleString("en-IN"), icon: AlertCircle, bg: "bg-rose-50 dark:bg-rose-950", iconColor: "text-rose-600", link: "/super_admin/dashboard/commissions" },
    { title: "COD Pending", value: o.codPayments.count.toLocaleString("en-IN"), sub: formatCurrency(o.codPayments.total), icon: Clock, bg: "bg-amber-50 dark:bg-amber-950", iconColor: "text-amber-600", link: "/super_admin/dashboard/payments" },
    { title: "Card Completed", value: o.cardPayments.count.toLocaleString("en-IN"), sub: formatCurrency(o.cardPayments.total), icon: CreditCard, bg: "bg-emerald-50 dark:bg-emerald-950", iconColor: "text-emerald-600", link: "/super_admin/dashboard/payments" },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Dashboard Overview</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Platform stats and recent activity at a glance</p>
        </div>
      </div>

      {/* Primary Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {primaryStats.map((s, i) => (
          <Card key={i} className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">{s.title}</p>
                  <p className="text-2xl font-bold tracking-tight">{s.value}</p>
                  <p className={`text-xs font-medium ${s.subColor}`}>{s.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${s.iconBg}`}><s.icon className={`size-5 ${s.iconColor}`} /></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Secondary Stats */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {secondaryStats.map((s, i) => (
          <Link key={i} to={s.link} className="group">
            <Card className="border-0 shadow-sm hover:shadow-md transition-shadow h-full">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${s.bg}`}><s.icon className={`size-4 ${s.iconColor}`} /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-muted-foreground truncate">{s.title}</p>
                    <p className="text-lg font-bold">{s.value}</p>
                    {s.sub && <p className="text-[10px] text-muted-foreground truncate">{s.sub}</p>}
                  </div>
                  <ArrowRight className="size-3.5 text-muted-foreground/30 group-hover:text-primary transition-colors" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Orders by Status + Users by Role */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Orders by Status */}
        <Card className="border-0 shadow-sm lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="size-4 text-primary" /> Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.ordersByStatus.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No order data</p>
            ) : (
              <>
                {/* Stacked bar */}
                <div className="flex h-4 rounded-full overflow-hidden mb-5">
                  {data.ordersByStatus.map((s) => (
                    <div key={s.status} title={`${s.status}: ${s.count}`}
                      className={`${STATUS_COLORS[s.status] || "bg-gray-400"} transition-all`}
                      style={{ width: `${(s.count / totalOrderStatus) * 100}%` }} />
                  ))}
                </div>
                {/* Legend grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {data.ordersByStatus.map((s) => {
                    const pct = totalOrderStatus > 0 ? ((s.count / totalOrderStatus) * 100).toFixed(1) : "0"
                    return (
                      <div key={s.status} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-muted/30">
                        <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${STATUS_COLORS[s.status] || "bg-gray-400"}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium capitalize truncate">{s.status.replace(/_/g, " ")}</p>
                          <p className="text-[11px] text-muted-foreground">{s.count} ({pct}%)</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Users by Role */}
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Users className="size-4 text-primary" /> Users by Role
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.usersByRole.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No user data</p>
            ) : (
              <div className="space-y-2.5">
                {data.usersByRole.map((r) => {
                  const conf = ROLE_CONFIG[r.role] || { color: "text-gray-600", bg: "bg-gray-600", iconBg: "bg-gray-50", label: r.role.replace(/_/g, " ") }
                  const pct = totalUsersByRole > 0 ? ((r.count / totalUsersByRole) * 100).toFixed(1) : "0"
                  return (
                    <div key={r.role} className="flex items-center gap-3 p-2.5 rounded-lg bg-muted/30">
                      <div className={`size-8 rounded-lg flex items-center justify-center text-white text-xs font-bold ${conf.bg}`}>
                        {r.count > 99 ? `${Math.round(r.count / 100)}${r.count >= 100 ? "+" : ""}` : r.count}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium">{conf.label}</p>
                          <span className="text-xs font-bold">{r.count.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 mt-1.5">
                          <div className={`h-full rounded-full ${conf.bg}`} style={{ width: `${Math.max((r.count / totalUsersByRole) * 100, 3)}%` }} />
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{pct}% of total</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders + Payment Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Activity className="size-4 text-primary" /> Recent Orders
              </CardTitle>
              <Link to="/super_admin/dashboard/orders" className="flex items-center gap-1 text-[11px] text-primary hover:underline font-medium">
                View all <ArrowRight className="size-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {data.recentOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No recent orders</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-2 font-medium">Order</th>
                      <th className="text-left py-2 font-medium">Customer</th>
                      <th className="text-left py-2 font-medium hidden sm:table-cell">Client</th>
                      <th className="text-right py-2 font-medium">Amount</th>
                      <th className="text-center py-2 font-medium">Status</th>
                      <th className="text-right py-2 font-medium hidden md:table-cell">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentOrders.map((order) => (
                      <tr key={order.id} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="py-2.5 font-medium">{order.orderNumber}</td>
                        <td className="py-2.5 text-muted-foreground truncate max-w-[100px]">{order.customer?.name || "—"}</td>
                        <td className="py-2.5 text-muted-foreground hidden sm:table-cell truncate max-w-[100px]">{order.client?.name || "—"}</td>
                        <td className="py-2.5 text-right font-semibold">{formatCurrency(order.total)}</td>
                        <td className="py-2.5 text-center"><StatusBadge status={order.status} /></td>
                        <td className="py-2.5 text-right text-muted-foreground hidden md:table-cell">{formatDate(order.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Payment Summary */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <CreditCard className="size-4 text-primary" /> Payment Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Total Payment */}
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="size-4 text-blue-600" />
                  <span className="text-xs font-semibold text-blue-700 dark:text-blue-400">Total Payments</span>
                </div>
                <p className="text-2xl font-bold text-blue-900 dark:text-blue-200">{formatCurrency(o.totalPayments.total)}</p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">{o.totalPayments.count.toLocaleString("en-IN")} completed transactions</p>
              </div>

              {/* Cancelled Total */}
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="size-4 text-rose-600" />
                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">Cancelled Orders Value</span>
                </div>
                <p className="text-2xl font-bold text-rose-900 dark:text-rose-200">{formatCurrency(o.cancelledTotal)}</p>
              </div>

              {/* COD */}
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="size-4 text-amber-600" />
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">Total COD Payments</span>
                </div>
                <p className="text-2xl font-bold text-amber-900 dark:text-amber-200">{formatCurrency(o.totalCODAll.total)}</p>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">{o.totalCODAll.count.toLocaleString("en-IN")} transactions</p>
              </div>

              {/* Card */}
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard className="size-4 text-emerald-600" />
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Total Card Payments</span>
                </div>
                <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-200">{formatCurrency(o.totalCardAll.total)}</p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">{o.totalCardAll.count.toLocaleString("en-IN")} transactions</p>
              </div>

              {/* Monthly */}
              <div className="rounded-xl bg-muted/30 p-4 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Monthly Breakdown</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">This month orders</span>
                  <span className="font-semibold">{m.orders}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">This month revenue</span>
                  <span className="font-semibold">{formatCurrency(m.revenue)}</span>
                </div>
                <div className="h-px bg-border" />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Last month orders</span>
                  <span className="font-medium text-muted-foreground">{m.lastMonthOrders}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Last month revenue</span>
                  <span className="font-medium text-muted-foreground">{formatCurrency(m.lastMonthRevenue)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
