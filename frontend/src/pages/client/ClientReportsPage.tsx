import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import {
  BarChart3, TrendingUp, Download, Package, ShoppingCart,
  Users, IndianRupee, Target, Truck,
  CheckCircle2, XCircle, Clock, AlertTriangle,
} from "lucide-react"

interface ReportData {
  totalRevenue: number | string
  totalOrders: number
  totalProducts: number
  activeProducts: number
  avgOrderValue: number | string
  topProducts: Array<{ name: string; totalSales: number; revenue: number }>
  topCustomers: Array<{ name: string; orders: number; spent: number }>
  monthlyRevenue: Array<{ month: string; revenue: number; orders: number }>
  statusBreakdown: Array<{ status: string; count: number; total: number | string }>
  categoryStats: Array<{ category: string; count: number; totalStock: number }>
  totalStock: number
  totalValue: number | string
}

const EMPTY: ReportData = {
  totalRevenue: 0, totalOrders: 0, totalProducts: 0, activeProducts: 0,
  avgOrderValue: 0, topProducts: [], topCustomers: [], monthlyRevenue: [],
  statusBreakdown: [], categoryStats: [], totalStock: 0, totalValue: 0,
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: any }> = {
  delivered: { color: "text-emerald-600", bg: "bg-emerald-50", icon: CheckCircle2 },
  completed: { color: "text-emerald-600", bg: "bg-emerald-50", icon: CheckCircle2 },
  shipped: { color: "text-blue-600", bg: "bg-blue-50", icon: Truck },
  out_for_delivery: { color: "text-blue-500", bg: "bg-blue-50", icon: Truck },
  processing: { color: "text-amber-600", bg: "bg-amber-50", icon: Clock },
  confirmed: { color: "text-amber-600", bg: "bg-amber-50", icon: Clock },
  packed: { color: "text-amber-500", bg: "bg-amber-50", icon: Package },
  pending: { color: "text-gray-600", bg: "bg-gray-50", icon: AlertTriangle },
  draft: { color: "text-gray-500", bg: "bg-gray-50", icon: AlertTriangle },
  cancelled: { color: "text-red-600", bg: "bg-red-50", icon: XCircle },
  returned: { color: "text-red-500", bg: "bg-red-50", icon: XCircle },
}

function BarChartSimple({ data, labelKey, valueKey, color, formatValue }: {
  data: Array<Record<string, any>>
  labelKey: string
  valueKey: string
  color?: string
  formatValue?: (v: number) => string
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <BarChart3 className="mb-3 size-10 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">No data available yet</p>
        <p className="text-xs text-muted-foreground/70 mt-1">Charts will appear once you have orders</p>
      </div>
    )
  }
  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0))
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-1 h-48 sm:h-56">
        {data.map((d, i) => {
          const val = Number(d[valueKey]) || 0
          const height = max > 0 ? (val / max) * 100 : 0
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-1 group cursor-default">
              <span className="text-[9px] font-semibold text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                {formatValue ? formatValue(val) : val}
              </span>
              <div
                className="w-full rounded-t-lg transition-all duration-300 group-hover:opacity-90 min-h-[2px]"
                style={{ height: `${Math.max(height, 3)}%`, backgroundColor: color || "hsl(var(--primary))" }}
              />
              <span className="text-[10px] text-gray-400 truncate max-w-full">{d[labelKey]}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function ClientReportsPage() {
  const [report, setReport] = useState<ReportData>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState("")

  const fetchReport = useCallback(async () => {
    setLoading(true)
    try {
      const params = period ? `?${period}` : ""
      const [orderStatsRes, productStatsRes] = await Promise.allSettled([
        api.get(`/orders/stats${params}`),
        api.get("/products/stats"),
      ])

      const r: ReportData = { ...EMPTY }

      if (orderStatsRes.status === "fulfilled") {
        const d = (orderStatsRes.value as any)?.data
        const ov = d?.overview || {}
        r.totalRevenue = ov.totalRevenue || 0
        r.totalOrders = ov.totalOrders || 0
        r.avgOrderValue = ov.avgOrderValue || 0
        r.statusBreakdown = d?.statusBreakdown || []
        if (d?.topCustomers && Array.isArray(d.topCustomers)) {
          r.topCustomers = d.topCustomers.slice(0, 5).map((c: any) => ({
            name: c.name || c.companyName || "Unknown",
            orders: c.orderCount || 0,
            spent: c.totalSpent || 0,
          }))
        }
        if (d?.monthlyTrend && Array.isArray(d.monthlyTrend)) {
          r.monthlyRevenue = d.monthlyTrend.map((m: any) => ({
            month: MONTH_NAMES[(m.month || 1) - 1] || String(m.month),
            revenue: m.revenue || 0,
            orders: m.count || 0,
          }))
        }
      }

      if (productStatsRes.status === "fulfilled") {
        const pd = (productStatsRes.value as any)?.data?.overview || {}
        r.totalProducts = pd.totalProducts || 0
        r.activeProducts = pd.activeProducts || 0
        r.totalStock = pd.totalStock || 0
        r.totalValue = pd.totalValue || 0
        const catData = (productStatsRes.value as any)?.data?.byCategory || []
        r.categoryStats = catData.slice(0, 5)
      }

      try {
        const topProdRes = await api.get("/products?limit=5&sort=-totalSold")
        if ((topProdRes as any).data && Array.isArray((topProdRes as any).data)) {
          r.topProducts = (topProdRes as any).data.map((p: any) => ({
            name: p.name,
            totalSales: p.totalSold || 0,
            revenue: (p.totalSold || 0) * (p.price || 0),
          }))
        }
      } catch { /* ignore */ }

      setReport(r)
    } catch {
      setReport(EMPTY)
    } finally {
      setLoading(false)
    }
  }, [period])

  useEffect(() => { fetchReport() }, [fetchReport])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  const totalStatusCount = report.statusBreakdown.reduce((sum, s) => sum + (s.count || 0), 0)

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Reports & Analytics</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Business performance insights at a glance</p>
        </div>
        <div className="flex gap-2">
          <select
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="">All Time</option>
            <option value="startDate=2026-01-01">2026</option>
            <option value="startDate=2026-01-01&endDate=2026-06-30">H1 2026</option>
            <option value="startDate=2026-07-01">H2 2026</option>
          </select>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Download className="size-4" /> Export
          </Button>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: "Total Revenue", value: formatCurrency(report.totalRevenue), icon: IndianRupee, gradient: "from-emerald-500 to-teal-600", sub: `${report.totalOrders} orders` },
          { label: "Total Orders", value: report.totalOrders, icon: ShoppingCart, gradient: "from-blue-500 to-indigo-600", sub: `Avg ${formatCurrency(report.avgOrderValue)}` },
          { label: "Active Products", value: report.activeProducts, icon: Package, gradient: "from-amber-500 to-orange-600", sub: `${report.totalStock} in stock` },
          { label: "Inventory Value", value: formatCurrency(report.totalValue), icon: Target, gradient: "from-violet-500 to-purple-600", sub: `${report.totalProducts} total` },
        ].map((s) => {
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

      {/* Order Status Breakdown */}
      {report.statusBreakdown.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="size-4 text-primary" />
              Order Status Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {report.statusBreakdown.map((s, i) => {
                const cfg = STATUS_CONFIG[s.status] || { color: "text-gray-600", bg: "bg-gray-50", icon: AlertTriangle }
                const Icon = cfg.icon
                const pct = totalStatusCount > 0 ? Math.round((s.count / totalStatusCount) * 100) : 0
                return (
                  <div key={i} className={`flex items-center gap-3 rounded-xl ${cfg.bg} p-3 transition-all hover:shadow-sm`}>
                    <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${cfg.bg} ${cfg.color}`}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium text-muted-foreground uppercase truncate">{s.status.replace(/_/g, " ")}</p>
                      <div className="flex items-baseline gap-1.5">
                        <p className="text-lg font-bold">{s.count}</p>
                        <span className="text-[10px] text-muted-foreground">{pct}%</span>
                      </div>
                      <p className="text-[10px] font-medium text-muted-foreground">{formatCurrency(s.total)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Products + Top Customers */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <TrendingUp className="size-4 text-primary" />
              Top Products
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {report.topProducts.length > 0 ? report.topProducts.map((p, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 p-3 transition-colors hover:bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className={`flex size-9 items-center justify-center rounded-lg text-xs font-bold ${
                    i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-gray-100 text-gray-600" : i === 2 ? "bg-orange-100 text-orange-700" : "bg-blue-50 text-blue-600"
                  }`}>
                    #{i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground">{p.totalSales} units sold</p>
                  </div>
                </div>
                <p className="text-sm font-bold shrink-0">{formatCurrency(p.revenue)}</p>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Package className="mb-2 size-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No products yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Users className="size-4 text-primary" />
              Top Customers
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {report.topCustomers.length > 0 ? report.topCustomers.map((c, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 p-3 transition-colors hover:bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className={`flex size-9 items-center justify-center rounded-full text-xs font-bold ${
                    i === 0 ? "bg-violet-100 text-violet-700" : i === 1 ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"
                  }`}>
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{c.name}</p>
                    <p className="text-[10px] text-muted-foreground">{c.orders} orders</p>
                  </div>
                </div>
                <p className="text-sm font-bold shrink-0">{formatCurrency(c.spent)}</p>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Users className="mb-2 size-8 text-muted-foreground/30" />
                <p className="text-xs text-muted-foreground">No customers yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Performance */}
      {report.categoryStats.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Package className="size-4 text-primary" />
              Category Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2.5">
              {report.categoryStats.map((cat, i) => {
                const maxCount = Math.max(...report.categoryStats.map(c => c.count))
                const pct = maxCount > 0 ? (cat.count / maxCount) * 100 : 0
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-24 sm:w-32 shrink-0">
                      <p className="text-sm font-medium truncate">{cat.category}</p>
                    </div>
                    <div className="flex-1 h-6 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-400 to-indigo-500 transition-all duration-500"
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                    <div className="w-16 shrink-0 text-right">
                      <p className="text-sm font-bold">{cat.count}</p>
                      <p className="text-[10px] text-muted-foreground">{cat.totalStock} stock</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <IndianRupee className="size-4 text-primary" />
              Monthly Revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <BarChartSimple
              data={report.monthlyRevenue}
              labelKey="month"
              valueKey="revenue"
              color="#10b981"
              formatValue={(v) => formatCurrency(v)}
            />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <ShoppingCart className="size-4 text-primary" />
              Monthly Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <BarChartSimple
              data={report.monthlyRevenue}
              labelKey="month"
              valueKey="orders"
              color="#6366f1"
              formatValue={(v) => `${v} orders`}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
