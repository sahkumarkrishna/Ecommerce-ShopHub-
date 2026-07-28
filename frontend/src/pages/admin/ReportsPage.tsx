import { useEffect, useState, useMemo, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import { DollarSign, TrendingUp, Package, Users, BarChart3, CreditCard, ShoppingCart, Calendar, Filter, Layers } from "lucide-react"

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]

type SalesRow = { year: number; month: number; orders: number; revenue: number; avgOrderValue: number }
type ProductRow = { _id: number; totalSold: number; totalRevenue: number; product_name: string; product_sku: string }
type FSORow = { _id: number; orders: number; revenue: number; fso_name: string; fso_email: string; fso_employeeId: string; fso_company: string }
type CommissionRow = { status: string; count: number; totalAmount: number }
type CategoryRow = { _id: string; revenue: number; orders: number }
type UserGrowthRow = { year: number; month: number; count: number }

const PIE_COLORS = ["#6366f1","#10b981","#f59e0b","#ef4444","#6b7280"]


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
    <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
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

function DonutChart({ data, total }: { data: { label: string; value: number; color: string }[]; total: number }) {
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
          <span className="text-[10px] text-muted-foreground">Total</span>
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

export default function ReportsPage() {
  const [loading, setLoading] = useState(true)
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [activeTab, setActiveTab] = useState<"overview" | "products" | "fso" | "commission" | "category">("overview")

  const [salesReport, setSalesReport] = useState<SalesRow[]>([])
  const [topProducts, setTopProducts] = useState<ProductRow[]>([])
  const [topFSOs, setTopFSOs] = useState<FSORow[]>([])
  const [commissionReport, setCommissionReport] = useState<CommissionRow[]>([])
  const [revenueByCategory, setRevenueByCategory] = useState<CategoryRow[]>([])
  const [userGrowth, setUserGrowth] = useState<UserGrowthRow[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (startDate) params.set("startDate", startDate)
      if (endDate) params.set("endDate", endDate)
      const qs = params.toString()
      const res = await api.get<{ data: { salesReport: SalesRow[]; topProducts: ProductRow[]; topFSOs: FSORow[]; commissionReport: CommissionRow[]; revenueByCategory: CategoryRow[]; userGrowth: UserGrowthRow[] } }>(`/admin/reports${qs ? "?" + qs : ""}`)
      const d = res.data
      setSalesReport(d.salesReport || [])
      setTopProducts(d.topProducts || [])
      setTopFSOs(d.topFSOs || [])
      setCommissionReport(d.commissionReport || [])
      setRevenueByCategory(d.revenueByCategory || [])
      setUserGrowth(d.userGrowth || [])
    } catch {
      setSalesReport([]); setTopProducts([]); setTopFSOs([]); setCommissionReport([]); setRevenueByCategory([]); setUserGrowth([])
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => { fetchData() }, [fetchData])

  const stats = useMemo(() => {
    const totalRevenue = salesReport.reduce((s, r) => s + (r.revenue || 0), 0)
    const totalOrders = salesReport.reduce((s, r) => s + (r.orders || 0), 0)
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
    const commissionTotal = commissionReport.reduce((s, r) => s + (r.totalAmount || 0), 0)
    const totalProductsSold = topProducts.reduce((s, r) => s + (r.totalSold || 0), 0)
    const totalUsers = userGrowth.reduce((s, r) => s + (r.count || 0), 0)
    const profit = totalRevenue - commissionTotal
    return { totalRevenue, totalOrders, avgOrderValue, commissionTotal, profit, totalProductsSold, totalUsers, productCount: topProducts.length }
  }, [salesReport, commissionReport, topProducts, userGrowth])

  const tabs = [
    { id: "overview" as const, label: "Overview", icon: BarChart3 },
    { id: "products" as const, label: "Products", icon: Package },
    { id: "fso" as const, label: "FSO Performance", icon: Users },
    { id: "commission" as const, label: "Commissions", icon: CreditCard },
    { id: "category" as const, label: "By Category", icon: ShoppingCart },
  ]

  if (loading) return <Skeleton />

  const maxMonthlyRevenue = Math.max(...salesReport.map(m => m.revenue), 1)
  const maxProductRevenue = Math.max(...topProducts.map(p => p.totalRevenue), 1)
  const maxFSORevenue = Math.max(...topFSOs.map(f => f.revenue), 1)
  const maxCategoryRevenue = Math.max(...revenueByCategory.map(c => c.revenue), 1)
  const maxUserGrowth = Math.max(...userGrowth.map(u => u.count), 1)

  const commissionTotal = commissionReport.reduce((s, r) => s + (r.totalAmount || 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 p-6 text-white sm:p-8">
        <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-4 right-12 size-20 rounded-full bg-white/5" />
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-white/80">Business intelligence and performance metrics</p>
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs bg-white/15 backdrop-blur px-3 py-1.5 rounded-lg">
              <Calendar className="size-3.5" />
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-transparent border-none outline-none text-xs w-24 text-white placeholder-white/60" placeholder="Start" />
              <span className="text-white/60">to</span>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-transparent border-none outline-none text-xs w-24 text-white placeholder-white/60" placeholder="End" />
            </div>
            <button onClick={fetchData} className="flex items-center gap-1.5 bg-white text-indigo-700 text-xs font-semibold px-3.5 py-1.5 rounded-lg hover:bg-white/90 transition-colors shadow-sm">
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

      {/* Stat Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Total Revenue", value: formatCurrency(stats.totalRevenue), icon: DollarSign, gradient: "from-emerald-500 to-teal-500", light: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
          { title: "Total Orders", value: stats.totalOrders.toLocaleString("en-IN"), icon: ShoppingCart, gradient: "from-blue-500 to-indigo-500", light: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
          { title: "Avg Order Value", value: formatCurrency(Math.round(stats.avgOrderValue)), icon: TrendingUp, gradient: "from-violet-500 to-purple-500", light: "bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300" },
          { title: "Net Profit", value: formatCurrency(stats.profit), icon: DollarSign, gradient: "from-amber-500 to-orange-500", light: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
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

      {/* Second Row Stats */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Commissions", value: formatCurrency(stats.commissionTotal), icon: CreditCard, color: "text-rose-600 bg-rose-50 dark:bg-rose-950 dark:text-rose-300" },
          { title: "Products Sold", value: stats.totalProductsSold.toLocaleString("en-IN"), icon: Package, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950 dark:text-indigo-300" },
          { title: "New Users", value: stats.totalUsers.toLocaleString("en-IN"), icon: Users, color: "text-cyan-600 bg-cyan-50 dark:bg-cyan-950 dark:text-cyan-300" },
          { title: "Product SKUs", value: stats.productCount.toLocaleString("en-IN"), icon: Layers, color: "text-teal-600 bg-teal-50 dark:bg-teal-950 dark:text-teal-300" },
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
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950"><BarChart3 className="size-3.5 text-indigo-600" /></div>
                  Monthly Revenue
                </CardTitle>
                <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{salesReport.length} months</span>
              </div>
            </CardHeader>
            <CardContent>
              {salesReport.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <BarChart3 className="size-8 mb-2 opacity-40" />
                  <p className="text-xs">No sales data available</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-end gap-1.5 h-48">
                    {salesReport.map((m, i) => {
                      const pct = (m.revenue / maxMonthlyRevenue) * 100
                      return (
                        <ChartBar key={i} pct={pct} color={`linear-gradient(to top, #6366f1, #818cf8)`}
                          label={`${MONTHS[m.month - 1]} ${m.year}`} value={formatCurrency(m.revenue)}
                          subtitle={`${m.orders} orders | Avg: ${formatCurrency(Math.round(m.avgOrderValue))}`} />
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

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <div className="p-1.5 rounded-lg bg-cyan-50 dark:bg-cyan-950"><Users className="size-3.5 text-cyan-600" /></div>
                  User Growth
                </CardTitle>
                <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{userGrowth.length} months</span>
              </div>
            </CardHeader>
            <CardContent>
              {userGrowth.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Users className="size-8 mb-2 opacity-40" />
                  <p className="text-xs">No user growth data</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-end gap-1.5 h-48">
                    {userGrowth.map((u, i) => {
                      const pct = (u.count / maxUserGrowth) * 100
                      return (
                        <ChartBar key={i} pct={pct} color={`linear-gradient(to top, #06b6d4, #22d3ee)`}
                          label={`${MONTHS[u.month - 1]} ${u.year}`} value={String(u.count)} />
                      )
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-2">
                    <span className="text-[10px] text-muted-foreground">Total new users: {stats.totalUsers}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-violet-50 dark:bg-violet-950"><Package className="size-3.5 text-violet-600" /></div>
                Top Products by Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Package className="size-8 mb-2 opacity-40" />
                  <p className="text-xs">No product data</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {topProducts.slice(0, 5).map((p, i) => (
                    <div key={p._id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium flex items-center gap-2">
                          <span className="text-muted-foreground w-4 text-center">{i + 1}</span>
                          <span className="truncate max-w-[180px]">{p.product_name}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground text-[10px]">{p.totalSold} sold</span>
                          <span className="font-semibold">{formatCurrency(p.totalRevenue)}</span>
                        </div>
                      </div>
                      <MiniBar value={p.totalRevenue} max={maxProductRevenue} color="bg-gradient-to-r from-violet-500 to-purple-400" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950"><Calendar className="size-3.5 text-amber-600" /></div>
                Monthly Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {salesReport.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Calendar className="size-8 mb-2 opacity-40" />
                  <p className="text-xs">No data</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-2 font-medium">Month</th>
                        <th className="text-right py-2 font-medium">Orders</th>
                        <th className="text-right py-2 font-medium">Revenue</th>
                        <th className="text-right py-2 font-medium">Avg Order</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesReport.map((m, i) => (
                        <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="py-2 font-medium">{MONTHS[m.month - 1]} {m.year}</td>
                          <td className="py-2 text-right">{m.orders}</td>
                          <td className="py-2 text-right font-semibold">{formatCurrency(m.revenue)}</td>
                          <td className="py-2 text-right text-muted-foreground">{formatCurrency(Math.round(m.avgOrderValue))}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t font-semibold text-xs">
                        <td className="py-2">Total</td>
                        <td className="py-2 text-right">{stats.totalOrders}</td>
                        <td className="py-2 text-right">{formatCurrency(stats.totalRevenue)}</td>
                        <td className="py-2 text-right text-muted-foreground">{formatCurrency(Math.round(stats.avgOrderValue))}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Products Tab */}
      {activeTab === "products" && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950"><Package className="size-3.5 text-indigo-600" /></div>
              Sales by Product — Top 10
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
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
                    {topProducts.map((p, i) => (
                      <tr key={p._id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 text-muted-foreground font-medium">{i + 1}</td>
                        <td className="py-3 font-medium">{p.product_name}</td>
                        <td className="py-3 text-muted-foreground font-mono text-[11px]">{p.product_sku || "—"}</td>
                        <td className="py-3 text-right">{p.totalSold.toLocaleString("en-IN")}</td>
                        <td className="py-3 text-right font-semibold">{formatCurrency(p.totalRevenue)}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <MiniBar value={p.totalRevenue} max={maxProductRevenue} color="bg-gradient-to-r from-violet-500 to-purple-400" />
                            <span className="text-[10px] text-muted-foreground w-10 text-right font-medium">{Math.round((p.totalRevenue / maxProductRevenue) * 100)}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 font-semibold text-xs">
                      <td colSpan={3} className="py-3">Total ({topProducts.length} products)</td>
                      <td className="py-3 text-right">{topProducts.reduce((s, p) => s + p.totalSold, 0).toLocaleString("en-IN")}</td>
                      <td className="py-3 text-right">{formatCurrency(topProducts.reduce((s, p) => s + p.totalRevenue, 0))}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* FSO Tab */}
      {activeTab === "fso" && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950"><Users className="size-3.5 text-blue-600" /></div>
              Field Sales Officer Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topFSOs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <Users className="size-10 mb-3 opacity-30" />
                <p className="text-sm font-medium">No FSO performance data</p>
                <p className="text-xs mt-1">Data will appear once FSOs process orders</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-3 font-medium w-8">#</th>
                      <th className="text-left py-3 font-medium">Name</th>
                      <th className="text-left py-3 font-medium">Employee ID</th>
                      <th className="text-right py-3 font-medium">Orders</th>
                      <th className="text-right py-3 font-medium">Revenue</th>
                      <th className="text-left py-3 font-medium w-40">Revenue Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topFSOs.map((f, i) => (
                      <tr key={f._id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 text-muted-foreground font-medium">{i + 1}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="size-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white text-[10px] font-bold">
                              {f.fso_name?.charAt(0)?.toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium">{f.fso_name}</div>
                              <div className="text-muted-foreground text-[11px]">{f.fso_email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-muted-foreground font-mono text-[11px]">{f.fso_employeeId || "—"}</td>
                        <td className="py-3 text-right">{f.orders}</td>
                        <td className="py-3 text-right font-semibold">{formatCurrency(f.revenue)}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <MiniBar value={f.revenue} max={maxFSORevenue} color="bg-gradient-to-r from-blue-500 to-cyan-400" />
                            <span className="text-[10px] text-muted-foreground w-10 text-right font-medium">{Math.round((f.revenue / maxFSORevenue) * 100)}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 font-semibold text-xs">
                      <td colSpan={3} className="py-3">Total ({topFSOs.length} FSOs)</td>
                      <td className="py-3 text-right">{topFSOs.reduce((s, f) => s + f.orders, 0)}</td>
                      <td className="py-3 text-right">{formatCurrency(topFSOs.reduce((s, f) => s + f.revenue, 0))}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Commission Tab */}
      {activeTab === "commission" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950"><CreditCard className="size-3.5 text-rose-600" /></div>
                Commission Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {commissionReport.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <CreditCard className="size-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No commission data</p>
                </div>
              ) : (
                <DonutChart
                  total={commissionReport.reduce((s, r) => s + r.count, 0)}
                  data={commissionReport.map((c, i) => ({
                    label: c.status.charAt(0).toUpperCase() + c.status.slice(1),
                    value: c.count,
                    color: PIE_COLORS[i % PIE_COLORS.length],
                  }))}
                />
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950"><CreditCard className="size-3.5 text-rose-600" /></div>
                Commission Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              {commissionReport.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <CreditCard className="size-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No data</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {commissionReport.map((c, i) => {
                    const statusColors: Record<string, { bg: string; bar: string; text: string }> = {
                      pending: { bg: "bg-amber-50 dark:bg-amber-950", bar: "bg-gradient-to-r from-amber-500 to-yellow-400", text: "text-amber-700 dark:text-amber-300" },
                      approved: { bg: "bg-emerald-50 dark:bg-emerald-950", bar: "bg-gradient-to-r from-emerald-500 to-green-400", text: "text-emerald-700 dark:text-emerald-300" },
                      paid: { bg: "bg-blue-50 dark:bg-blue-950", bar: "bg-gradient-to-r from-blue-500 to-cyan-400", text: "text-blue-700 dark:text-blue-300" },
                      rejected: { bg: "bg-rose-50 dark:bg-rose-950", bar: "bg-gradient-to-r from-rose-500 to-pink-400", text: "text-rose-700 dark:text-rose-300" },
                      cancelled: { bg: "bg-gray-50 dark:bg-gray-900", bar: "bg-gradient-to-r from-gray-400 to-gray-300", text: "text-gray-700 dark:text-gray-300" },
                    }
                    const sc = statusColors[c.status] || statusColors.cancelled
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
                        <MiniBar value={c.totalAmount} max={commissionTotal || 1} color={sc.bar} />
                      </div>
                    )
                  })}
                  <div className="border-t pt-3 mt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">Total Commission Value</span>
                      <span className="text-sm font-bold">{formatCurrency(commissionTotal)}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Category Tab */}
      {activeTab === "category" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-950"><ShoppingCart className="size-3.5 text-orange-600" /></div>
                Revenue by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              {revenueByCategory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <ShoppingCart className="size-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No category data</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-end gap-2 h-52">
                    {revenueByCategory.map((c, i) => {
                      const pct = (c.revenue / maxCategoryRevenue) * 100
                      const label = c._id || "Uncategorized"
                      return (
                        <ChartBar key={i} pct={pct} color={`linear-gradient(to top, ${PIE_COLORS[i % PIE_COLORS.length]}, ${PIE_COLORS[i % PIE_COLORS.length]}dd)`}
                          label={label} value={formatCurrency(c.revenue)} subtitle={`${c.orders} orders`} />
                      )
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-2">
                    <span className="text-[10px] text-muted-foreground">{revenueByCategory.length} categories</span>
                    <span className="text-[10px] text-muted-foreground">Total: {formatCurrency(revenueByCategory.reduce((s, c) => s + c.revenue, 0))}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-950"><ShoppingCart className="size-3.5 text-orange-600" /></div>
                Category Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {revenueByCategory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <ShoppingCart className="size-10 mb-3 opacity-30" />
                  <p className="text-sm font-medium">No data</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="text-left py-3 font-medium">Category</th>
                        <th className="text-right py-3 font-medium">Orders</th>
                        <th className="text-right py-3 font-medium">Revenue</th>
                        <th className="text-left py-3 font-medium w-40">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {revenueByCategory.map((c, i) => (
                        <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                          <td className="py-3 font-medium flex items-center gap-2">
                            <div className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            {c._id || "Uncategorized"}
                          </td>
                          <td className="py-3 text-right">{c.orders}</td>
                          <td className="py-3 text-right font-semibold">{formatCurrency(c.revenue)}</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <MiniBar value={c.revenue} max={maxCategoryRevenue} color={`bg-[${PIE_COLORS[i % PIE_COLORS.length]}]`} />
                              <span className="text-[10px] text-muted-foreground w-10 text-right font-medium">{Math.round((c.revenue / maxCategoryRevenue) * 100)}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 font-semibold text-xs">
                        <td className="py-3">Total</td>
                        <td className="py-3 text-right">{revenueByCategory.reduce((s, c) => s + c.orders, 0)}</td>
                        <td className="py-3 text-right">{formatCurrency(revenueByCategory.reduce((s, c) => s + c.revenue, 0))}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
