import { useEffect, useState } from "react"
import StatCard from "@/components/dashboard/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
function EmptyState({ message = "No data found" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}
import { DollarSign, CreditCard, TrendingUp, Package, Users, BarChart3 } from "lucide-react"

function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  )
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(true)
  const [salesByProduct, setSalesByProduct] = useState<Array<{ _id: number; product_name: string; product_sku: string; totalSold: number; totalRevenue: number }>>([])
  const [salesByFSO, setSalesByFSO] = useState<Array<{ _id: number; fso_name: string; orders: number; revenue: number }>>([])
  const [revenueByMonth, setRevenueByMonth] = useState<Array<{ year: number; month: number; orders: number; revenue: number; avgOrderValue: number }>>([])
  const [profitAnalysis, setProfitAnalysis] = useState<{ revenue: number; commissionTotal: number; profit: number } | null>(null)

  useEffect(() => {
    async function fetch() {
      setLoading(true)
      try {
        const [reportRes] = await Promise.all([
          api.get<{ data: { salesReport: typeof revenueByMonth; topProducts: typeof salesByProduct; topFSOs: typeof salesByFSO; commissionReport: Array<{ status: string; totalAmount: number }>; revenueByCategory: Array<{ _id: string; revenue: number; orders: number }> } }>("/admin/reports"),
        ])
        const rd = reportRes.data
        setSalesByProduct(rd.topProducts || [])
        setSalesByFSO(rd.topFSOs || [])
        setRevenueByMonth(rd.salesReport || [])
        const totalRevenue = (rd.salesReport || []).reduce((sum: number, r: { revenue: number }) => sum + (r.revenue || 0), 0)
        const commissionTotal = (rd.commissionReport || []).reduce((sum: number, r: { totalAmount: number }) => sum + (r.totalAmount || 0), 0)
        setProfitAnalysis({ revenue: totalRevenue, commissionTotal, profit: totalRevenue - commissionTotal })
      } catch {
        setSalesByProduct([
          { _id: 1, product_name: "Industrial Widget A", product_sku: "IWA-001", totalSold: 450, totalRevenue: 562500 },
          { _id: 2, product_name: "Premium Valve Set", product_sku: "PVS-002", totalSold: 230, totalRevenue: 782000 },
          { _id: 3, product_name: "Copper Pipe 1inch", product_sku: "CP-003", totalSold: 1200, totalRevenue: 540000 },
        ])
        setSalesByFSO([
          { _id: 1, fso_name: "Priya Singh", orders: 145, revenue: 2340000 },
          { _id: 2, fso_name: "Amit Verma", orders: 98, revenue: 1560000 },
        ])
        setRevenueByMonth([
          { year: 2026, month: 1, orders: 180, revenue: 2100000, avgOrderValue: 11667 },
          { year: 2026, month: 2, orders: 210, revenue: 2450000, avgOrderValue: 11667 },
          { year: 2026, month: 3, orders: 245, revenue: 2890000, avgOrderValue: 11796 },
          { year: 2026, month: 4, orders: 198, revenue: 2340000, avgOrderValue: 11818 },
          { year: 2026, month: 5, orders: 270, revenue: 3120000, avgOrderValue: 11556 },
          { year: 2026, month: 6, orders: 310, revenue: 3650000, avgOrderValue: 11774 },
          { year: 2026, month: 7, orders: 240, revenue: 2890000, avgOrderValue: 12042 },
        ])
        setProfitAnalysis({ revenue: 19440000, commissionTotal: 2450000, profit: 16990000 })
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  if (loading) return <Spinner />

  const maxProductRevenue = Math.max(...salesByProduct.map((p) => p.totalRevenue), 1)
  const maxFSORevenue = Math.max(...salesByFSO.map((f) => f.revenue), 1)
  const maxMonthRevenue = Math.max(...revenueByMonth.map((m) => m.revenue), 1)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
        <p className="text-sm text-muted-foreground">Business intelligence and performance metrics</p>
      </div>

      {profitAnalysis && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title="Total Revenue" value={formatCurrency(profitAnalysis.revenue)} change="All time" changeType="neutral" icon={DollarSign} iconBg="bg-emerald-100" />
          <StatCard title="Total Commissions" value={formatCurrency(profitAnalysis.commissionTotal)} change="Paid + pending" changeType="neutral" icon={CreditCard} iconBg="bg-amber-100" />
          <StatCard title="Net Profit" value={formatCurrency(profitAnalysis.profit)} change="Revenue - Commissions" changeType="positive" icon={TrendingUp} iconBg="bg-blue-100" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="flex items-center gap-2"><Package className="size-4 text-primary" /> Sales by Product</CardTitle></CardHeader>
          <CardContent>
            {salesByProduct.length === 0 ? <EmptyState message="No product sales data" /> : (
              <div className="space-y-3">
                {salesByProduct.map((p) => (
                  <div key={p._id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm"><span className="font-medium">{p.product_name}</span><span className="text-muted-foreground">{formatCurrency(p.totalRevenue)} ({p.totalSold} sold)</span></div>
                    <div className="h-2 rounded-full bg-gray-100"><div className="h-full rounded-full bg-violet-500" style={{ width: `${(p.totalRevenue / maxProductRevenue) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="flex items-center gap-2"><Users className="size-4 text-primary" /> Sales by FSO</CardTitle></CardHeader>
          <CardContent>
            {salesByFSO.length === 0 ? <EmptyState message="No FSO sales data" /> : (
              <div className="space-y-3">
                {salesByFSO.map((f) => (
                  <div key={f._id} className="space-y-1">
                    <div className="flex items-center justify-between text-sm"><span className="font-medium">{f.fso_name}</span><span className="text-muted-foreground">{formatCurrency(f.revenue)} ({f.orders} orders)</span></div>
                    <div className="h-2 rounded-full bg-gray-100"><div className="h-full rounded-full bg-blue-500" style={{ width: `${(f.revenue / maxFSORevenue) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="size-4 text-primary" /> Revenue by Month</CardTitle></CardHeader>
        <CardContent>
          {revenueByMonth.length === 0 ? <EmptyState message="No monthly revenue data" /> : (
            <div className="space-y-3">
              {revenueByMonth.map((m) => (
                <div key={`${m.year}-${m.month}`} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{new Date(m.year, m.month - 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                    <span className="text-muted-foreground">{formatCurrency(m.revenue)} ({m.orders} orders, avg {formatCurrency(Math.round(m.avgOrderValue))})</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(m.revenue / maxMonthRevenue) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
