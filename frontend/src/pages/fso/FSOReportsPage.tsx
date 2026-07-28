import { useEffect, useState, useMemo, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { api } from "@/lib/api"
import {
  DollarSign, TrendingUp, Package, Users, BarChart3, CreditCard,
  ShoppingCart, Calendar, Filter, Truck, CheckCircle2, XCircle,
  Clock, AlertCircle,
} from "lucide-react"

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

interface ReportData {
  overview: {
    totalOrders: number; totalRevenue: number; avgOrderValue: number
    deliveredOrders: number; cancelledOrders: number; activeOrders: number; paidOrders: number
  }
  customers: { totalCustomers: number; activeCustomers: number }
  commissions: { totalEarned: number; pendingAmount: number; paidAmount: number; approvedAmount: number }
  monthly: Array<{ year: number; month: number; orders: number; revenue: number }>
  byStatus: Array<{ status: string; count: number; total: number }>
  topProducts: Array<{ productId: number; product_name: string; product_sku: string; totalSold: number; totalRevenue: number }>
  recentOrders: Array<{ id: number; orderNumber: string; total: number; status: string; paymentStatus: string; paymentMethod: string; created_at: string; customer_name: string }>
  commissionByStatus: Array<{ status: string; count: number; totalAmount: number }>
}

const PIE_COLORS = ["#10b981","#6366f1","#f59e0b","#ef4444","#6b7280"]

function Skeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-muted rounded-lg" />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-muted rounded-2xl" />)}
      </div>
      <div className="h-10 w-80 bg-muted rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 bg-muted rounded-2xl" />
        <div className="h-72 bg-muted rounded-2xl" />
      </div>
    </div>
  )
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-700 ease-out ${color}`} style={{ width: `${Math.max((value / (max || 1)) * 100, 2)}%` }} />
    </div>
  )
}

function ChartBar({ pct, color, label, value, subtitle }: { pct: number; color: string; label: string; value: string; subtitle?: string }) {
  return (
    <div className="flex-1 flex flex-col items-center gap-1 group cursor-default" title={`${label}\n${value}${subtitle ? `\n${subtitle}` : ""}`}>
      <span className="text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity text-foreground">{value}</span>
      <div className="w-full rounded-t-lg transition-all duration-700 ease-out bg-gradient-to-t opacity-90 group-hover:opacity-100 group-hover:scale-x-105"
        style={{ height: `${Math.max(pct, 2)}%`, background: color }} />
      <span className="text-[10px] text-muted-foreground truncate max-w-full text-center">{label}</span>
    </div>
  )
}

function DonutChart({ data, total, label }: { data: { label: string; value: number; color: string }[]; total: number; label: string }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  let accumulated = 0

  return (
    <div className="flex items-center gap-6">
      <div className="relative">
        <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="14" />
          {data.filter(d => d.value > 0).map((d, i) => {
            const pct = total > 0 ? d.value / total : 0
            const dash = pct * circumference
            const offset = accumulated * circumference
            accumulated += pct
            return (
              <circle key={i} cx="70" cy="70" r={radius} fill="none" stroke={d.color} strokeWidth="14"
                strokeDasharray={`${dash} ${circumference - dash}`} strokeDashoffset={-offset}
                className="transition-all duration-1000 ease-out" strokeLinecap="round" />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold">{total}</span>
          <span className="text-[10px] text-muted-foreground">{label}</span>
        </div>
      </div>
      <div className="flex-1 space-y-2">
        {data.map((d, i) => (
          <div key={i} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
              <span className="text-muted-foreground">{d.label}</span>
            </div>
            <span className="font-semibold">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function FSOReportsPage() {
  const [loading, setLoading] = useState(true)
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [activeTab, setActiveTab] = useState<"overview" | "products" | "orders" | "commission">("overview")
  const [report, setReport] = useState<ReportData | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (startDate) params.set("startDate", startDate)
      if (endDate) params.set("endDate", endDate)
      const qs = params.toString()
      const res = await api.get<{ data: ReportData }>(`/fso/report${qs ? "?" + qs : ""}`)
      setReport(res.data as any)
    } catch {
      setReport(null)
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => { fetchData() }, [fetchData])

  const stats = useMemo(() => {
    if (!report) return null
    const o = report.overview
    const c = report.commissions
    return {
      totalRevenue: o.totalRevenue,
      totalOrders: o.totalOrders,
      avgOrderValue: o.avgOrderValue,
      deliveredOrders: o.deliveredOrders,
      cancelledOrders: o.cancelledOrders,
      activeOrders: o.activeOrders,
      paidOrders: o.paidOrders,
      totalCustomers: report.customers.totalCustomers,
      activeCustomers: report.customers.activeCustomers,
      totalEarned: c.totalEarned,
      pendingAmount: c.pendingAmount,
      paidAmount: c.paidAmount,
      approvedAmount: c.approvedAmount,
      netEarnings: c.totalEarned,
    }
  }, [report])

  const tabs = [
    { id: "overview" as const, label: "Overview", icon: BarChart3 },
    { id: "products" as const, label: "Products", icon: Package },
    { id: "orders" as const, label: "Recent Orders", icon: ShoppingCart },
    { id: "commission" as const, label: "Commissions", icon: CreditCard },
  ]

  if (loading) return <Skeleton />
  if (!report || !stats) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
        <AlertCircle className="size-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">Failed to load report data</p>
        <button onClick={fetchData} className="mt-3 text-xs text-primary hover:underline">Retry</button>
      </div>
    )
  }

  const maxMonthlyRevenue = Math.max(...report.monthly.map(m => m.revenue), 1)
  const maxProductRevenue = Math.max(...report.topProducts.map(p => p.totalRevenue), 1)
  const maxStatusTotal = Math.max(...report.byStatus.map(s => s.total), 1)
  const maxCommissionAmount = Math.max(...report.commissionByStatus.map(c => c.totalAmount), 1)

  const statusColors: Record<string, { bg: string; bar: string; text: string; icon: any }> = {
    pending: { bg: "bg-amber-50", bar: "bg-gradient-to-r from-amber-500 to-yellow-400", text: "text-amber-700", icon: Clock },
    processing: { bg: "bg-blue-50", bar: "bg-gradient-to-r from-blue-500 to-cyan-400", text: "text-blue-700", icon: Truck },
    shipped: { bg: "bg-indigo-50", bar: "bg-gradient-to-r from-indigo-500 to-purple-400", text: "text-indigo-700", icon: Truck },
    delivered: { bg: "bg-emerald-50", bar: "bg-gradient-to-r from-emerald-500 to-green-400", text: "text-emerald-700", icon: CheckCircle2 },
    completed: { bg: "bg-emerald-50", bar: "bg-gradient-to-r from-emerald-500 to-green-400", text: "text-emerald-700", icon: CheckCircle2 },
    cancelled: { bg: "bg-rose-50", bar: "bg-gradient-to-r from-rose-500 to-pink-400", text: "text-rose-700", icon: XCircle },
    returned: { bg: "bg-orange-50", bar: "bg-gradient-to-r from-orange-500 to-red-400", text: "text-orange-700", icon: XCircle },
  }

  const commissionStatusColors: Record<string, { bg: string; bar: string; text: string }> = {
    pending: { bg: "bg-amber-50", bar: "bg-gradient-to-r from-amber-500 to-yellow-400", text: "text-amber-700" },
    approved: { bg: "bg-emerald-50", bar: "bg-gradient-to-r from-emerald-500 to-green-400", text: "text-emerald-700" },
    paid: { bg: "bg-blue-50", bar: "bg-gradient-to-r from-blue-500 to-cyan-400", text: "text-blue-700" },
    rejected: { bg: "bg-rose-50", bar: "bg-gradient-to-r from-rose-500 to-pink-400", text: "text-rose-700" },
    cancelled: { bg: "bg-gray-50", bar: "bg-gradient-to-r from-gray-400 to-gray-300", text: "text-gray-700" },
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-500 p-6 text-white sm:p-8">
        <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-4 right-12 size-20 rounded-full bg-white/5" />
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-white/80">Your personal sales performance insights</p>
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs bg-white/15 backdrop-blur px-3 py-1.5 rounded-lg">
              <Calendar className="size-3.5" />
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent border-none outline-none text-xs w-24 text-white placeholder-white/60" placeholder="Start" />
              <span className="text-white/60">to</span>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent border-none outline-none text-xs w-24 text-white placeholder-white/60" placeholder="End" />
            </div>
            <button onClick={fetchData} className="flex items-center gap-1.5 bg-white text-emerald-700 text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-white/90 transition-colors shadow-sm">
              <Filter className="size-3.5" />
              Apply
            </button>
            {(startDate || endDate) && (
              <button onClick={() => { setStartDate(""); setEndDate("") }} className="text-xs text-white/70 hover:text-white px-2 py-1.5 rounded-lg hover:bg-white/10 transition-colors">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stat Cards - Row 1 */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Total Revenue", value: formatCurrency(stats.totalRevenue), icon: DollarSign, gradient: "from-emerald-500 to-teal-500", light: "bg-emerald-50 text-emerald-700" },
          { title: "Total Orders", value: stats.totalOrders.toLocaleString("en-IN"), icon: ShoppingCart, gradient: "from-blue-500 to-indigo-500", light: "bg-blue-50 text-blue-700" },
          { title: "Avg Order Value", value: formatCurrency(Math.round(stats.avgOrderValue)), icon: TrendingUp, gradient: "from-violet-500 to-purple-500", light: "bg-violet-50 text-violet-700" },
          { title: "Active Customers", value: stats.activeCustomers.toLocaleString("en-IN"), icon: Users, gradient: "from-amber-500 to-orange-500", light: "bg-amber-50 text-amber-700" },
        ].map((s, i) => (
          <Card key={i} className="border-0 shadow-sm hover:shadow-lg transition-all duration-300 group overflow-hidden relative">
            <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${s.gradient}`} />
            <CardContent className="p-4 pt-5">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{s.title}</p>
                  <p className="text-xl font-bold tracking-tight">{s.value}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${s.light} group-hover:scale-110 transition-transform`}>
                  <s.icon className="size-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Stat Cards - Row 2 */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Delivered", value: stats.deliveredOrders.toLocaleString("en-IN"), icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
          { title: "Active Orders", value: stats.activeOrders.toLocaleString("en-IN"), icon: Truck, color: "text-blue-600 bg-blue-50" },
          { title: "Cancelled", value: stats.cancelledOrders.toLocaleString("en-IN"), icon: XCircle, color: "text-rose-600 bg-rose-50" },
          { title: "Commission Earned", value: formatCurrency(stats.totalEarned), icon: CreditCard, color: "text-indigo-600 bg-indigo-50" },
        ].map((s, i) => (
          <Card key={i} className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{s.title}</p>
                  <p className="text-xl font-bold tracking-tight">{s.value}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${s.color}`}><s.icon className="size-4" /></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-xl overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${activeTab === t.id ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-background/50"}`}>
            <t.icon className="size-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Monthly Revenue Chart */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <div className="p-1.5 rounded-lg bg-emerald-50"><BarChart3 className="size-3.5 text-emerald-600" /></div>
                  Monthly Revenue
                </CardTitle>
                <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{report.monthly.length} months</span>
              </div>
            </CardHeader>
            <CardContent>
              {report.monthly.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <BarChart3 className="size-8 mb-2 opacity-40" />
                  <p className="text-xs">No sales data available</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-end gap-1.5 h-48">
                    {report.monthly.map((m, i) => {
                      const pct = (m.revenue / maxMonthlyRevenue) * 100
                      return (
                        <ChartBar key={i} pct={pct} color="linear-gradient(to top, #10b981, #34d399)"
                          label={`${MONTHS[m.month - 1]} ${m.year}`} value={formatCurrency(m.revenue)}
                          subtitle={`${m.orders} orders`} />
                      )
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-2">
                    <span className="text-[10px] text-muted-foreground">Total: {formatCurrency(stats.totalRevenue)}</span>
                    <span className="text-[10px] text-muted-foreground">{stats.totalOrders} orders</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Orders by Status */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <div className="p-1.5 rounded-lg bg-blue-50"><ShoppingCart className="size-3.5 text-blue-600" /></div>
                  Orders by Status
                </CardTitle>
                <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{report.byStatus.length} statuses</span>
              </div>
            </CardHeader>
            <CardContent>
              {report.byStatus.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <ShoppingCart className="size-8 mb-2 opacity-40" />
                  <p className="text-xs">No order data available</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {report.byStatus.map((s, i) => {
                    const sc = statusColors[s.status] || { bg: "bg-gray-50", bar: "bg-gradient-to-r from-gray-400 to-gray-300", text: "text-gray-700", icon: AlertCircle }
                    const Icon = sc.icon
                    return (
                      <div key={i} className={`rounded-xl p-3 ${sc.bg}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Icon className={`size-3.5 ${sc.text}`} />
                            <span className="text-xs font-semibold capitalize">{s.status}</span>
                            <span className="text-[10px] text-muted-foreground">({s.count} orders)</span>
                          </div>
                          <span className={`text-sm font-bold ${sc.text}`}>{formatCurrency(s.total)}</span>
                        </div>
                        <MiniBar value={s.total} max={maxStatusTotal} color={sc.bar} />
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Commission Summary */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-indigo-50"><CreditCard className="size-3.5 text-indigo-600" /></div>
                Commission Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { label: "Total Earned", value: stats.totalEarned, color: "text-indigo-700 bg-indigo-50", bar: "bg-gradient-to-r from-indigo-500 to-purple-400" },
                  { label: "Paid", value: stats.paidAmount, color: "text-emerald-700 bg-emerald-50", bar: "bg-gradient-to-r from-emerald-500 to-green-400" },
                  { label: "Pending", value: stats.pendingAmount, color: "text-amber-700 bg-amber-50", bar: "bg-gradient-to-r from-amber-500 to-yellow-400" },
                  { label: "Approved", value: stats.approvedAmount, color: "text-blue-700 bg-blue-50", bar: "bg-gradient-to-r from-blue-500 to-cyan-400" },
                ].map((c, i) => (
                  <div key={i} className={`rounded-xl p-3 ${c.color.split(" ")[1]}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold">{c.label}</span>
                      <span className={`text-sm font-bold ${c.color.split(" ")[0]}`}>{formatCurrency(c.value)}</span>
                    </div>
                    <MiniBar value={c.value} max={stats.totalEarned || 1} color={c.bar} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Customer Stats */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-amber-50"><Users className="size-3.5 text-amber-600" /></div>
                Customer Overview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-6">
                <div className="relative">
                  <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
                    <circle cx="70" cy="70" r={54} fill="none" stroke="#f3f4f6" strokeWidth="14" />
                    <circle cx="70" cy="70" r={54} fill="none" stroke="#10b981" strokeWidth="14"
                      strokeDasharray={`${(stats.activeCustomers / (stats.totalCustomers || 1)) * 2 * Math.PI * 54} ${2 * Math.PI * 54}`}
                      className="transition-all duration-1000 ease-out" strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold">{stats.totalCustomers}</span>
                    <span className="text-[10px] text-muted-foreground">Total</span>
                  </div>
                </div>
                <div className="flex-1 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <span className="text-muted-foreground">Active</span>
                    </div>
                    <span className="font-semibold">{stats.activeCustomers}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                      <span className="text-muted-foreground">Inactive</span>
                    </div>
                    <span className="font-semibold">{stats.totalCustomers - stats.activeCustomers}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground">Activation Rate</span>
                      <span className="text-xs font-bold text-emerald-700">
                        {stats.totalCustomers > 0 ? Math.round((stats.activeCustomers / stats.totalCustomers) * 100) : 0}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Products Tab */}
      {activeTab === "products" && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="p-1.5 rounded-lg bg-emerald-50"><Package className="size-3.5 text-emerald-600" /></div>
              Top Products by Revenue — Top 10
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.topProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Package className="size-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">No product sales data</p>
                <p className="text-xs mt-1">Sales data will appear once orders are placed</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-3 font-medium w-8">#</th>
                      <th className="text-left py-3 font-medium">Product</th>
                      <th className="text-left py-3 font-medium">SKU</th>
                      <th className="text-right py-3 font-medium">Qty Sold</th>
                      <th className="text-right py-3 font-medium">Revenue</th>
                      <th className="text-left py-3 font-medium w-40">Revenue Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.topProducts.map((p, i) => (
                      <tr key={p.productId} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 text-muted-foreground font-medium">{i + 1}</td>
                        <td className="py-3 font-medium">{p.product_name}</td>
                        <td className="py-3 text-muted-foreground font-mono text-[11px]">{p.product_sku || "—"}</td>
                        <td className="py-3 text-right">{p.totalSold.toLocaleString("en-IN")}</td>
                        <td className="py-3 text-right font-semibold">{formatCurrency(p.totalRevenue)}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <MiniBar value={p.totalRevenue} max={maxProductRevenue} color="bg-gradient-to-r from-emerald-500 to-teal-400" />
                            <span className="text-[10px] text-muted-foreground w-10 text-right font-medium">{Math.round((p.totalRevenue / maxProductRevenue) * 100)}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 font-semibold text-xs">
                      <td colSpan={3} className="py-3">Total ({report.topProducts.length} products)</td>
                      <td className="py-3 text-right">{report.topProducts.reduce((s, p) => s + p.totalSold, 0).toLocaleString("en-IN")}</td>
                      <td className="py-3 text-right">{formatCurrency(report.topProducts.reduce((s, p) => s + p.totalRevenue, 0))}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Orders Tab */}
      {activeTab === "orders" && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="p-1.5 rounded-lg bg-blue-50"><ShoppingCart className="size-3.5 text-blue-600" /></div>
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.recentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <ShoppingCart className="size-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">No recent orders</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-3 font-medium">Order #</th>
                      <th className="text-left py-3 font-medium">Customer</th>
                      <th className="text-right py-3 font-medium">Amount</th>
                      <th className="text-left py-3 font-medium">Status</th>
                      <th className="text-left py-3 font-medium">Payment</th>
                      <th className="text-right py-3 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.recentOrders.map((o) => (
                      <tr key={o.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 font-medium">{o.orderNumber}</td>
                        <td className="py-3 text-muted-foreground">{o.customer_name || "—"}</td>
                        <td className="py-3 text-right font-semibold">{formatCurrency(o.total)}</td>
                        <td className="py-3"><StatusBadge status={o.status} /></td>
                        <td className="py-3">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${o.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                            {o.paymentStatus === "paid" ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                            {o.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right text-muted-foreground">{formatDate(o.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Commission Tab */}
      {activeTab === "commission" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Commission Donut */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-indigo-50"><CreditCard className="size-3.5 text-indigo-600" /></div>
                Commission Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.commissionByStatus.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <CreditCard className="size-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No commission data</p>
                </div>
              ) : (
                <DonutChart
                  total={report.commissionByStatus.reduce((s, r) => s + r.count, 0)}
                  label="Total"
                  data={report.commissionByStatus.map((c, i) => ({
                    label: c.status.charAt(0).toUpperCase() + c.status.slice(1),
                    value: c.count,
                    color: PIE_COLORS[i % PIE_COLORS.length],
                  }))}
                />
              )}
            </CardContent>
          </Card>

          {/* Commission Details */}
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-indigo-50"><CreditCard className="size-3.5 text-indigo-600" /></div>
                Commission Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.commissionByStatus.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <CreditCard className="size-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No data</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {report.commissionByStatus.map((c, i) => {
                    const sc = commissionStatusColors[c.status] || commissionStatusColors.pending
                    return (
                      <div key={i} className={`rounded-xl p-3 ${sc.bg}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className={`h-2.5 w-2.5 rounded-full ${sc.bar}`} />
                            <span className="text-xs font-semibold capitalize">{c.status}</span>
                            <span className="text-[10px] text-muted-foreground">({c.count} entries)</span>
                          </div>
                          <span className={`text-sm font-bold ${sc.text}`}>{formatCurrency(c.totalAmount)}</span>
                        </div>
                        <MiniBar value={c.totalAmount} max={maxCommissionAmount || 1} color={sc.bar} />
                      </div>
                    )
                  })}
                  <div className="border-t pt-3 mt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">Total Commission Value</span>
                      <span className="text-sm font-bold">{formatCurrency(stats.totalEarned)}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
