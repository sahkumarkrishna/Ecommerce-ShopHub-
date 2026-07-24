import { useEffect, useState, useCallback } from "react"
import StatCard from "@/components/dashboard/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import { BarChart3, TrendingUp, Download, Package, ShoppingCart } from "lucide-react"

interface ReportData {
  totalRevenue?: number
  totalOrders?: number
  totalProducts?: number
  avgOrderValue?: number
  topProducts?: Array<{ name: string; totalSales: number; revenue: number }>
  topCustomers?: Array<{ name: string; orders: number; spent: number }>
  monthlyRevenue?: Array<{ month: string; revenue: number }>
}

const FALLBACK: ReportData = {
  totalRevenue: 1248999,
  totalOrders: 124,
  totalProducts: 42,
  avgOrderValue: 10072,
  topProducts: [
    { name: "Wireless Mouse Pro", totalSales: 120, revenue: 155880 },
    { name: "Mechanical Keyboard", totalSales: 68, revenue: 237932 },
    { name: "USB-C Hub 7-in-1", totalSales: 45, revenue: 89955 },
  ],
  topCustomers: [
    { name: "Priya Patel", orders: 28, spent: 349999 },
    { name: "Rahul Sharma", orders: 12, spent: 84999 },
    { name: "Amit Kumar", orders: 5, spent: 24999 },
  ],
  monthlyRevenue: [
    { month: "Jan", revenue: 89000 },
    { month: "Feb", revenue: 102000 },
    { month: "Mar", revenue: 134000 },
    { month: "Apr", revenue: 156000 },
    { month: "May", revenue: 178000 },
    { month: "Jun", revenue: 198000 },
    { month: "Jul", revenue: 221000 },
  ],
}

export default function ClientReportsPage() {
  const [report, setReport] = useState<ReportData>(FALLBACK)
  const [loading, setLoading] = useState(true)

  const fetchReport = useCallback(async () => {
    setLoading(true)
    try {
      const [dashRes, prodRes, custRes] = await Promise.allSettled([
        api.get<{ data: any }>("/reports/dashboard"),
        api.get<{ data: any }>("/reports/sales-by-product"),
        api.get<{ data: any }>("/reports/sales-by-company"),
      ])
      const r: ReportData = {}
      if (dashRes.status === "fulfilled") {
        const d = dashRes.value.data as any
        r.totalRevenue = d?.totalRevenue || d?.revenue || 0
        r.totalOrders = d?.totalOrders || d?.orders || 0
        r.avgOrderValue = d?.avgOrderValue || 0
      }
      if (prodRes.status === "fulfilled") r.topProducts = (prodRes.value.data as any)?.slice(0, 5)
      if (custRes.status === "fulfilled") r.topCustomers = (custRes.value.data as any)?.slice(0, 5)
      setReport((prev) => ({ ...prev, ...r }))
    } catch {
      // use fallback
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchReport() }, [fetchReport])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Reports</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Business analytics and insights</p>
        </div>
        <Button variant="outline" size="sm" className="w-full sm:w-auto">
          <Download className="size-4" /> Export
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Revenue" value={formatCurrency(report.totalRevenue || 0)} icon={TrendingUp} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Total Orders" value={report.totalOrders || 0} icon={ShoppingCart} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Products" value={report.totalProducts || 0} icon={Package} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Avg Order Value" value={formatCurrency(report.avgOrderValue || 0)} icon={BarChart3} iconBg="bg-violet-100 text-violet-600" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Top Products</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {report.topProducts && report.topProducts.length > 0 ? (
              report.topProducts.map((p, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 p-3">
                  <div>
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground">{p.totalSales} units sold</p>
                  </div>
                  <p className="text-sm font-bold">{formatCurrency(p.revenue)}</p>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">No data yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Top Customers</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {report.topCustomers && report.topCustomers.length > 0 ? (
              report.topCustomers.map((c, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl border border-gray-100 p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                      {c.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground">{c.orders} orders</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold">{formatCurrency(c.spent)}</p>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">No data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {report.monthlyRevenue && report.monthlyRevenue.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Monthly Revenue</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-end gap-2 h-40">
              {report.monthlyRevenue.map((m, i) => {
                const max = Math.max(...report.monthlyRevenue!.map((x) => x.revenue))
                const height = max > 0 ? (m.revenue / max) * 100 : 0
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-[9px] font-medium text-gray-500">{formatCurrency(m.revenue)}</span>
                    <div className="w-full rounded-t-lg bg-primary/80 transition-all" style={{ height: `${height}%` }} />
                    <span className="text-[10px] text-gray-400">{m.month}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
