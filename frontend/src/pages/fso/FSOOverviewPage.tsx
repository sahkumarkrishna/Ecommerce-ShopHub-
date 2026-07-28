import { useEffect, useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import { api } from "@/lib/api"
import {
  TrendingUp, ShoppingCart, Users, CreditCard, Package, Truck,
  Clock, CheckCircle2, ArrowRight,
} from "lucide-react"

interface DashboardData {
  orders: { totalOrders: number; totalRevenue: number; pendingOrders: number; processingOrders: number; shippedOrders: number; deliveredOrders: number; cancelledOrders: number }
  customers: { totalCustomers: number; activeCustomers: number }
  commissions: { totalCommissions: number; totalEarned: number; pendingAmount: number; paidAmount: number }
  recentOrders: any[]
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; dot: string }> = {
  pending: { color: "text-amber-700", bg: "bg-amber-50 border-amber-200", dot: "bg-amber-500" },
  confirmed: { color: "text-blue-700", bg: "bg-blue-50 border-blue-200", dot: "bg-blue-500" },
  processing: { color: "text-indigo-700", bg: "bg-indigo-50 border-indigo-200", dot: "bg-indigo-500" },
  shipped: { color: "text-cyan-700", bg: "bg-cyan-50 border-cyan-200", dot: "bg-cyan-500" },
  out_for_delivery: { color: "text-teal-700", bg: "bg-teal-50 border-teal-200", dot: "bg-teal-500" },
  delivered: { color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  completed: { color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  cancelled: { color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
}

const ORDER_STATUSES = [
  { key: "pendingOrders", label: "Pending", status: "pending", icon: Clock, gradient: "from-amber-400 to-orange-500" },
  { key: "processingOrders", label: "Processing", status: "processing", icon: Package, gradient: "from-blue-400 to-indigo-500" },
  { key: "shippedOrders", label: "Shipped", status: "shipped", icon: Truck, gradient: "from-violet-400 to-purple-500" },
  { key: "deliveredOrders", label: "Delivered", status: "delivered", icon: CheckCircle2, gradient: "from-emerald-400 to-green-500" },
]

export default function FSOOverviewPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: DashboardData }>("/fso/dashboard")
      setData(res.data as any)
    } catch {
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDashboard() }, [fetchDashboard])

  if (loading) return (
    <div className="space-y-5">
      <div className="h-40 animate-pulse rounded-2xl bg-gradient-to-r from-gray-100 to-gray-200" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </div>
  )

  if (!data) return (
    <div className="flex h-64 items-center justify-center rounded-2xl bg-gray-50">
      <p className="text-sm text-muted-foreground">Failed to load dashboard</p>
    </div>
  )

  const o = data.orders
  const c = data.customers
  const cm = data.commissions
  const totalActive = (Number(o.pendingOrders) || 0) + (Number(o.processingOrders) || 0) + (Number(o.shippedOrders) || 0)

  return (
    <div className="space-y-5">
      {/* Gradient Header */}
      <div className="rounded-2xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 p-6 text-white shadow-lg shadow-blue-500/20">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Welcome Back</h1>
            <p className="mt-1 text-sm text-cyan-100">Here's your field sales overview</p>
          </div>
          <div className="hidden size-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm lg:flex">
            <TrendingUp className="size-7" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Total Revenue</p>
            <p className="text-xl font-bold">{formatCurrency(o.totalRevenue)}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Total Orders</p>
            <p className="text-xl font-bold">{o.totalOrders}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Customers</p>
            <p className="text-xl font-bold">{c.totalCustomers}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Commission Earned</p>
            <p className="text-xl font-bold">{formatCurrency(cm.totalEarned)}</p>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ORDER_STATUSES.map((s) => {
          const count = Number(o[s.key as keyof typeof o] || 0)
          return (
            <div
              key={s.key}
              onClick={() => navigate(`/field_sales_officer/dashboard/orders?status=${s.status}`)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md hover:border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium text-gray-400">{s.label}</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">{count}</p>
                </div>
                <div className={`flex size-11 items-center justify-center rounded-xl bg-gradient-to-br ${s.gradient} text-white shadow-sm`}>
                  <s.icon className="size-5" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-[10px] font-medium text-gray-400 group-hover:text-blue-600">
                View all <ArrowRight className="size-3" />
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom Row: Active + Commission + Recent */}
      <div className="grid gap-3 lg:grid-cols-3">
        {/* Active Orders Summary */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Pipeline Summary</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
              {totalActive} active
            </span>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Pending</span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${o.totalOrders ? (Number(o.pendingOrders) / Number(o.totalOrders)) * 100 : 0}%` }} />
                </div>
                <span className="text-xs font-semibold">{o.pendingOrders}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Processing</span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-indigo-400" style={{ width: `${o.totalOrders ? (Number(o.processingOrders) / Number(o.totalOrders)) * 100 : 0}%` }} />
                </div>
                <span className="text-xs font-semibold">{o.processingOrders}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Shipped</span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-cyan-400" style={{ width: `${o.totalOrders ? (Number(o.shippedOrders) / Number(o.totalOrders)) * 100 : 0}%` }} />
                </div>
                <span className="text-xs font-semibold">{o.shippedOrders}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">Delivered</span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-emerald-400" style={{ width: `${o.totalOrders ? (Number(o.deliveredOrders) / Number(o.totalOrders)) * 100 : 0}%` }} />
                </div>
                <span className="text-xs font-semibold">{o.deliveredOrders}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Commission Card */}
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Commissions</h3>
            <div className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white">
              <CreditCard className="size-4.5" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 p-3">
              <p className="text-[10px] font-medium text-amber-600">Total Earned</p>
              <p className="text-xl font-bold text-amber-700">{formatCurrency(cm.totalEarned)}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-emerald-50 p-3 text-center">
                <p className="text-[9px] font-medium text-emerald-600">Paid</p>
                <p className="text-sm font-bold text-emerald-700">{formatCurrency(cm.paidAmount)}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-center">
                <p className="text-[9px] font-medium text-amber-600">Pending</p>
                <p className="text-sm font-bold text-amber-700">{formatCurrency(cm.pendingAmount)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-gray-900">Recent Orders</h3>
            <button onClick={() => navigate("/field_sales_officer/dashboard/orders")} className="text-[10px] font-semibold text-blue-600 hover:text-blue-700">
              View All
            </button>
          </div>
          <div className="divide-y divide-gray-50">
            {data.recentOrders.length === 0 ? (
              <div className="p-5 text-center text-xs text-gray-400">No recent orders</div>
            ) : (
              data.recentOrders.slice(0, 5).map((order: any) => {
                const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
                return (
                  <div key={order.id} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                        <ShoppingCart className="size-4 text-gray-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold font-mono truncate">{order.orderNumber}</p>
                        <p className="text-[10px] text-gray-400 truncate">{order.customer?.name || "Unknown"}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="text-xs font-bold">{formatCurrency(order.total)}</p>
                        <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-medium capitalize ${cfg.bg} ${cfg.color}`}>
                          <span className={`size-1 rounded-full ${cfg.dot}`} />
                          {order.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      {/* Active Customers Card */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 text-white">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Your Customers</p>
              <p className="text-xs text-gray-400">{c.totalCustomers} total &middot; {c.activeCustomers} active</p>
            </div>
          </div>
          <button onClick={() => navigate("/field_sales_officer/dashboard/customers")} className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-50 transition-all">
            View Customers <ArrowRight className="size-3" />
          </button>
        </div>
      </div>
    </div>
  )
}
