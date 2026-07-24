import { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import {
  ShoppingCart,
  Users,
  Package,
  CreditCard,
  TrendingUp,
  ArrowRight,
  DollarSign,
} from "lucide-react"

interface DashboardStats {
  totalOrders?: number
  totalCustomers?: number
  totalProducts?: number
  totalRevenue?: number
  pendingCommissions?: number
  recentOrders?: Array<{ id: number; orderNumber: string; total: number; status: string; created_at: string }>
}

const FALLBACK: DashboardStats = {
  totalOrders: 124,
  totalCustomers: 86,
  totalProducts: 42,
  totalRevenue: 1248999,
  pendingCommissions: 32500,
  recentOrders: [
    { id: 1, orderNumber: "ORD-4001", total: 4999, status: "delivered", created_at: "2026-07-23" },
    { id: 2, orderNumber: "ORD-4000", total: 14999, status: "shipped", created_at: "2026-07-22" },
    { id: 3, orderNumber: "ORD-3999", total: 8499, status: "processing", created_at: "2026-07-21" },
  ],
}

export default function ClientOverviewPage() {
  const [stats, setStats] = useState<DashboardStats>(FALLBACK)
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    setLoading(true)
    try {
      const [ordersRes, customersRes, productsRes, commRes] = await Promise.allSettled([
        api.get<{ data: any[]; total: number }>("/orders?limit=5"),
        api.get<{ data: any; total: number }>("/customers?limit=1"),
        api.get<{ data: any }>("/products/stats"),
        api.get<{ data: any }>("/commissions/stats"),
      ])
      const s: DashboardStats = {}
      if (ordersRes.status === "fulfilled") {
        s.totalOrders = ordersRes.value.total || (ordersRes.value.data as any).length
        s.recentOrders = (ordersRes.value.data as any).slice(0, 5)
      }
      if (customersRes.status === "fulfilled") s.totalCustomers = customersRes.value.total
      if (productsRes.status === "fulfilled") {
        const pd = productsRes.value.data as any
        s.totalProducts = pd?.totalProducts || pd?.total || 0
      }
      if (commRes.status === "fulfilled") {
        const cd = commRes.value.data as any
        s.totalRevenue = cd?.totalRevenue || cd?.totalAmount || 0
        s.pendingCommissions = cd?.pendingAmount || cd?.pending || 0
      }
      setStats((prev) => ({ ...prev, ...s }))
    } catch {
      // use fallback
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchStats() }, [fetchStats])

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
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Business Dashboard</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Your business performance at a glance</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <StatCard title="Total Orders" value={stats.totalOrders || 0} icon={ShoppingCart} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Customers" value={stats.totalCustomers || 0} icon={Users} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Products" value={stats.totalProducts || 0} icon={Package} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Revenue" value={formatCurrency(stats.totalRevenue || 0)} icon={TrendingUp} iconBg="bg-violet-100 text-violet-600" />
        <StatCard title="Pending Payout" value={formatCurrency(stats.pendingCommissions || 0)} icon={CreditCard} iconBg="bg-orange-100 text-orange-600" />
        <StatCard title="Payments" value={formatCurrency(stats.totalRevenue || 0)} icon={DollarSign} iconBg="bg-pink-100 text-pink-600" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold">Recent Orders</CardTitle>
            <Link to="/client/dashboard/orders">
              <Button variant="ghost" size="sm" className="text-xs gap-1">View All <ArrowRight className="size-3" /></Button>
            </Link>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {stats.recentOrders && stats.recentOrders.length > 0 ? (
              stats.recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between rounded-xl border border-gray-100 p-3">
                  <div>
                    <p className="text-sm font-semibold">{order.orderNumber}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatCurrency(order.total)}</p>
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">No orders yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Manage Products", icon: Package, href: "/client/dashboard/products", color: "bg-blue-50 text-blue-600 hover:bg-blue-100" },
                { label: "View Orders", icon: ShoppingCart, href: "/client/dashboard/orders", color: "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" },
                { label: "Customers", icon: Users, href: "/client/dashboard/customers", color: "bg-violet-50 text-violet-600 hover:bg-violet-100" },
                { label: "Commissions", icon: CreditCard, href: "/client/dashboard/commissions", color: "bg-amber-50 text-amber-600 hover:bg-amber-100" },
              ].map((action) => {
                const Icon = action.icon
                return (
                  <Link key={action.label} to={action.href} className={`flex items-center gap-2.5 rounded-xl p-3 text-sm font-medium transition-colors ${action.color}`}>
                    <Icon className="size-4" /> {action.label}
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
