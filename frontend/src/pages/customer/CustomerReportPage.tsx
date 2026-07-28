import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import StatusBadge from "@/components/dashboard/StatusBadge"
import {
  DollarSign, ShoppingCart, Package, TrendingUp, BarChart3,
  CreditCard, RotateCcw, Calendar, Layers,
} from "lucide-react"

interface ReportData {
  overview: {
    totalOrders: number
    totalSpent: number
    avgOrderValue: number
    deliveredOrders: number
    cancelledOrders: number
    activeOrders: number
    paidOrders: number
    cancelledValue: number
    firstOrderDate: string | null
    lastOrderDate: string | null
  }
  monthly: Array<{ year: number; month: number; orders: number; revenue: number }>
  byStatus: Array<{ status: string; count: number; total: number }>
  byPaymentMethod: Array<{ method: string; count: number; total: number }>
  topProducts: Array<{ productId: number; name: string; totalQty: number; totalSpent: number; orderCount: number }>
  recentOrders: Array<{ id: number; orderNumber: string; total: number; status: string; paymentStatus: string; paymentMethod: string; created_at: string }>
  returns: { totalReturns: number; completedReturns: number; pendingReturns: number; totalRefundAmount: number }
  spendingTrend: Array<{ month: string; spending: number }>
  orderFrequency: Array<{ month: string; orders: number }>
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
const PIE_COLORS = ["#6366f1","#10b981","#f59e0b","#ef4444","#8b5cf6","#06b6d4"]

const STATUS_COLORS: Record<string, string> = {
  delivered: "#10b981", completed: "#10b981", pending: "#f59e0b",
  confirmed: "#3b82f6", processing: "#f59e0b", shipped: "#8b5cf6",
  out_for_delivery: "#06b6d4", cancelled: "#ef4444", refunded: "#6b7280",
  returned: "#ef4444", packed: "#f97316",
}

function Skeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-muted rounded-lg" />
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-muted rounded-2xl" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 bg-muted rounded-2xl" />
        <div className="h-64 bg-muted rounded-2xl" />
      </div>
    </div>
  )
}

function DonutChart({ data, size = 160 }: { data: { label: string; value: number; color: string }[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  if (total === 0) return <div className="flex items-center justify-center h-40 text-xs text-muted-foreground">No data</div>
  const r = size / 2 - 10
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * r
  let accumulated = 0
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {data.map((d, i) => {
          const pct = d.value / total
          const dashoffset = circumference * (1 - pct)
          const rotation = (accumulated / total) * 360 - 90
          accumulated += d.value
          return (
            <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={d.color} strokeWidth="20"
              strokeDasharray={circumference} strokeDashoffset={dashoffset}
              transform={`rotate(${rotation} ${cx} ${cy})`}
              style={{ transition: "stroke-dashoffset 0.6s ease" }} />
          )
        })}
        <text x={cx} y={cy - 6} textAnchor="middle" className="fill-foreground text-lg font-bold">{total}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" className="fill-muted-foreground text-[10px] font-medium">TOTAL</text>
      </svg>
      <div className="space-y-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="text-[11px] text-muted-foreground truncate max-w-[100px]">{d.label}</span>
            <span className="text-[11px] font-bold ml-auto">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function BarChart({ data, height = 180 }: { data: { label: string; value: number; color?: string }[]; height?: number }) {
  const maxVal = Math.max(...data.map(d => d.value), 1)
  const barW = Math.max(20, Math.min(40, Math.floor(500 / Math.max(data.length, 1))))
  const chartW = data.length * (barW + 8)
  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: chartW, height }} className="relative">
        <div className="absolute inset-0 flex items-end gap-2">
          {data.map((d, i) => {
            const h = maxVal > 0 ? (d.value / maxVal) * (height - 30) : 0
            const color = d.color || PIE_COLORS[i % PIE_COLORS.length]
            return (
              <div key={i} className="flex flex-col items-center" style={{ width: barW }}>
                <span className="text-[9px] font-bold text-muted-foreground mb-0.5">{d.value > 0 ? `₹${(d.value / 1000).toFixed(0)}k` : ""}</span>
                <div className="w-full rounded-t-md transition-all duration-500" style={{ height: Math.max(h, 2), backgroundColor: color }} />
                <span className="text-[8px] text-muted-foreground mt-1 text-center leading-tight whitespace-nowrap">{d.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function CustomerReportPage() {
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<"overview" | "products" | "payments" | "returns">("overview")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getCustomerReport() as { data: ReportData }
      setData((res as any).data)
    } catch { setData(null) } finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  if (loading) return <Skeleton />
  if (!data) return <div className="flex items-center justify-center py-20"><p className="text-sm text-muted-foreground">Failed to load report</p></div>

  const o = data.overview
  const lifetime = o.totalSpent
  const avg = o.avgOrderValue
  const completionRate = o.totalOrders > 0 ? ((o.deliveredOrders / o.totalOrders) * 100).toFixed(0) : "0"
  const retentionMonths = data.monthly.length

  const spendingData = data.spendingTrend.map(s => {
    const [, m] = s.month.split("-")
    return { label: MONTHS[parseInt(m, 10) - 1], value: s.spending, color: "#6366f1" }
  })

  const statusData = data.byStatus.map((s, i) => ({
    label: s.status.replace(/_/g, " "), value: s.count, color: STATUS_COLORS[s.status] || PIE_COLORS[i % PIE_COLORS.length],
  }))

  const paymentData = data.byPaymentMethod.map((p, i) => ({
    label: p.method === "cash_on_delivery" ? "COD" : p.method === "card" ? "Card" : p.method?.toUpperCase() || "Other",
    value: p.count, color: PIE_COLORS[i % PIE_COLORS.length],
  }))

  const orderFreqData = data.orderFrequency.map(s => {
    const [, m] = s.month.split("-")
    return { label: MONTHS[parseInt(m, 10) - 1], value: s.orders, color: "#10b981" }
  })

  const tabs = [
    { key: "overview" as const, label: "Overview", icon: BarChart3 },
    { key: "products" as const, label: "Products", icon: Package },
    { key: "payments" as const, label: "Payments", icon: CreditCard },
    { key: "returns" as const, label: "Returns", icon: RotateCcw },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Report</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Your shopping history and spending insights</p>
      </div>

      {/* Primary Stats */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Total Spent", value: formatCurrency(lifetime), sub: `Across ${o.totalOrders} orders`, icon: DollarSign, gradient: "from-emerald-500 to-teal-600" },
          { title: "Avg Order Value", value: formatCurrency(avg), sub: `Delivered: ${o.deliveredOrders}`, icon: TrendingUp, gradient: "from-blue-500 to-indigo-600" },
          { title: "Active Orders", value: o.activeOrders, sub: `${o.activeOrders} in progress`, icon: ShoppingCart, gradient: "from-amber-500 to-orange-500" },
          { title: "Completion Rate", value: `${completionRate}%`, sub: `${retentionMonths} months active`, icon: Layers, gradient: "from-violet-500 to-purple-600" },
        ].map((s, i) => (
          <div key={i} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${s.gradient} p-4 text-white shadow-lg sm:p-5`}>
            <s.icon className="absolute -right-2 -top-2 size-16 text-white/10" />
            <p className="text-[11px] font-medium text-white/70">{s.title}</p>
            <p className="mt-1 text-2xl font-bold sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-[11px] text-white/60">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              tab === t.key ? "bg-primary text-primary-foreground shadow-md" : "bg-white text-gray-500 border border-gray-200 hover:border-gray-300"
            }`}>
            <t.icon className="size-3.5" />{t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Spending Trend */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><TrendingUp className="size-4 text-primary" /> Spending Trend</CardTitle></CardHeader>
              <CardContent className="pt-0">
                {spendingData.length > 0 ? <BarChart data={spendingData} height={200} /> : <p className="text-xs text-muted-foreground text-center py-8">No data</p>}
              </CardContent>
            </Card>

            {/* Order Frequency */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><ShoppingCart className="size-4 text-primary" /> Orders per Month</CardTitle></CardHeader>
              <CardContent className="pt-0">
                {orderFreqData.length > 0 ? <BarChart data={orderFreqData} height={200} /> : <p className="text-xs text-muted-foreground text-center py-8">No data</p>}
              </CardContent>
            </Card>
          </div>

          {/* Orders by Status + Recent Orders */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="border-0 shadow-sm lg:col-span-1">
              <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><Package className="size-4 text-primary" /> Orders by Status</CardTitle></CardHeader>
              <CardContent className="pt-0">
                <DonutChart data={statusData} size={140} />
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-sm font-semibold">
                  <span className="flex items-center gap-2"><Calendar className="size-4 text-primary" /> Recent Orders</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {data.recentOrders.map(order => (
                    <div key={order.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 hover:bg-gray-50/50 transition-colors">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{order.orderNumber}</p>
                        <p className="text-[11px] text-muted-foreground">{formatDate(order.created_at)}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold">{formatCurrency(order.total)}</p>
                        <StatusBadge status={order.status} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Insights */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><TrendingUp className="size-4 text-primary" /> Quick Insights</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Total Orders", value: o.totalOrders, color: "text-blue-600 bg-blue-50" },
                  { label: "Delivered", value: o.deliveredOrders, color: "text-emerald-600 bg-emerald-50" },
                  { label: "Cancelled", value: o.cancelledOrders, color: "text-red-600 bg-red-50" },
                  { label: "Paid", value: o.paidOrders, color: "text-violet-600 bg-violet-50" },
                ].map((s, i) => (
                  <div key={i} className={`rounded-xl p-3 text-center ${s.color}`}>
                    <p className="text-2xl font-bold">{s.value}</p>
                    <p className="text-[10px] font-medium">{s.label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Products Tab */}
      {tab === "products" && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><Package className="size-4 text-primary" /> Top Products</CardTitle></CardHeader>
          <CardContent className="pt-0">
            {data.topProducts.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No products purchased yet</p>
            ) : (
              <div className="space-y-2">
                {data.topProducts.map((p, i) => {
                  const maxSpent = data.topProducts[0]?.totalSpent || 1
                  const pct = (p.totalSpent / maxSpent) * 100
                  return (
                    <div key={p.productId} className="rounded-xl border border-gray-100 p-3 hover:bg-gray-50/50 transition-colors">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xs font-bold">
                          #{i + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate">{p.name}</p>
                          <p className="text-[10px] text-muted-foreground">{p.orderCount} order{p.orderCount !== 1 ? "s" : ""} · {p.totalQty} qty</p>
                        </div>
                        <p className="text-sm font-bold shrink-0">{formatCurrency(p.totalSpent)}</p>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Payments Tab */}
      {tab === "payments" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><CreditCard className="size-4 text-primary" /> Payment Methods</CardTitle></CardHeader>
              <CardContent className="pt-0">
                <DonutChart data={paymentData} size={140} />
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><DollarSign className="size-4 text-primary" /> Payment Breakdown</CardTitle></CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {data.byPaymentMethod.map((p, i) => (
                    <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 p-3">
                      <div className="flex items-center gap-3">
                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <div>
                          <p className="text-sm font-semibold capitalize">{p.method === "cash_on_delivery" ? "COD" : p.method}</p>
                          <p className="text-[10px] text-muted-foreground">{p.count} order{p.count !== 1 ? "s" : ""}</p>
                        </div>
                      </div>
                      <p className="text-sm font-bold">{formatCurrency(p.total)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Monthly Spending */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><BarChart3 className="size-4 text-primary" /> Monthly Spending</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {data.spendingTrend.map((s, i) => {
                  const maxSpend = Math.max(...data.spendingTrend.map(x => x.spending), 1)
                  const pct = (s.spending / maxSpend) * 100
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="w-10 text-[11px] font-medium text-muted-foreground">{MONTHS[parseInt(s.month.split("-")[1], 10) - 1]}</span>
                      <div className="flex-1 h-6 rounded-full bg-gray-50 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700 flex items-center justify-end pr-2" style={{ width: `${Math.max(pct, 5)}%` }}>
                          {pct > 25 && <span className="text-[9px] font-bold text-white">{formatCurrency(s.spending)}</span>}
                        </div>
                      </div>
                      {pct <= 25 && <span className="text-[10px] font-bold text-muted-foreground">{formatCurrency(s.spending)}</span>}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Returns Tab */}
      {tab === "returns" && (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: "Total Returns", value: data.returns.totalReturns, icon: RotateCcw, gradient: "from-blue-500 to-indigo-600" },
              { label: "Completed", value: data.returns.completedReturns, icon: Package, gradient: "from-emerald-500 to-teal-600" },
              { label: "Refund Amount", value: formatCurrency(data.returns.totalRefundAmount), icon: DollarSign, gradient: "from-amber-500 to-orange-500" },
            ].map((s, i) => (
              <div key={i} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${s.gradient} p-5 text-white shadow-lg`}>
                <s.icon className="absolute -right-2 -top-2 size-14 text-white/10" />
                <p className="text-[11px] font-medium text-white/70">{s.label}</p>
                <p className="mt-1 text-2xl font-bold sm:text-3xl">{s.value}</p>
              </div>
            ))}
          </div>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-sm font-semibold"><RotateCcw className="size-4 text-primary" /> Return Policy Info</CardTitle></CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-4">
                  <p className="text-sm font-semibold text-blue-800">Return Window: 7 Days</p>
                  <p className="text-xs text-blue-600 mt-1">All returns must be initiated within 7 days of delivery. Items must be in original packaging.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { label: "Replacement", desc: "Get a replacement for defective items", color: "bg-indigo-50 border-indigo-200" },
                    { label: "Exchange", desc: "Swap for a different product", color: "bg-violet-50 border-violet-200" },
                    { label: "Refund", desc: "Full refund to original method", color: "bg-emerald-50 border-emerald-200" },
                  ].map((item, i) => (
                    <div key={i} className={`rounded-xl border p-3 ${item.color}`}>
                      <p className="text-xs font-bold">{item.label}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
