import { useEffect, useState, useCallback } from "react"
import { Link } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  Search, Package, Truck, MapPin,
  ChevronDown, ChevronUp, Calendar, X, CheckCircle2,
  ShoppingBag, Box, IndianRupee, ShieldCheck,
  CreditCard, Clock, CircleDollarSign,
} from "lucide-react"

interface OrderItem {
  id?: number
  product_id?: number
  name: string
  quantity: number
  price: number
  sku?: string
  image?: string
}

interface OrderData {
  id: number
  orderNumber: string
  total: number
  subtotal?: number
  taxAmount?: number
  deliveryFee?: number
  packagingFee?: number
  couponDiscount?: number
  couponCode?: string
  discount?: number
  shippingCost?: number
  status: string
  paymentStatus: string
  paymentMethod?: string
  created_at: string
  expectedDeliveryDate?: string
  shippedAt?: string
  deliveredAt?: string
  shippingAddress?: any
  notes?: string
  items?: OrderItem[]
  clientName?: string
  client?: { name: string; email?: string } | null
  fieldSalesOfficer?: { name: string } | null
}

interface DashboardStats {
  totalPayments: { count: number; total: number }
  cancelledTotal: number
  codPayments: { count: number; total: number }
  cardPayments: { count: number; total: number }
  totalOrders: number
  activeOrders: number
}

const ORDER_STEPS = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"]
const STATUS_ALL = [
  { value: "", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
]

const statusIconColors: Record<string, string> = {
  pending: "text-gray-500 bg-gray-100",
  confirmed: "text-blue-500 bg-blue-50",
  processing: "text-amber-500 bg-amber-50",
  packed: "text-orange-500 bg-orange-50",
  shipped: "text-violet-500 bg-violet-50",
  out_for_delivery: "text-cyan-500 bg-cyan-50",
  delivered: "text-emerald-500 bg-emerald-50",
  completed: "text-emerald-600 bg-emerald-50",
  cancelled: "text-red-500 bg-red-50",
}

const statusBadge: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border border-blue-200",
  processing: "bg-amber-50 text-amber-700 border border-amber-200",
  packed: "bg-orange-50 text-orange-700 border border-orange-200",
  shipped: "bg-violet-50 text-violet-700 border border-violet-200",
  out_for_delivery: "bg-cyan-50 text-cyan-700 border border-cyan-200",
  delivered: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border border-red-200",
}

const stepDotColors: Record<string, string> = {
  pending: "bg-gray-400",
  confirmed: "bg-blue-500",
  processing: "bg-amber-500",
  shipped: "bg-violet-500",
  out_for_delivery: "bg-cyan-500",
  delivered: "bg-emerald-500",
}

function formatDate(date: string): string {
  if (!date) return "—"
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`
}

function getEstimatedDelivery(orderDate: string): Date {
  const d = new Date(orderDate)
  d.setDate(d.getDate() + 3)
  return d
}

function getDeliveryInfo(orderDate: string, status: string, expectedDate?: string, deliveredAt?: string): { label: string; date: string; color: string } {
  if (status === "delivered" || status === "completed") return { label: "Delivered on", date: deliveredAt ? formatDate(deliveredAt) : formatDate(orderDate), color: "text-emerald-600" }
  if (status === "cancelled") return { label: "Cancelled", date: "", color: "text-red-500" }
  if (expectedDate) {
    const est = new Date(expectedDate)
    const today = new Date()
    const diff = Math.ceil((est.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (diff <= 0) return { label: "Expected today", date: "", color: "text-emerald-600" }
    if (diff === 1) return { label: "Expected tomorrow", date: "", color: "text-amber-600" }
    return { label: "Expected by", date: formatDate(est.toISOString()), color: "text-[#2874F0]" }
  }
  const est = getEstimatedDelivery(orderDate)
  const today = new Date()
  const diff = Math.ceil((est.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diff <= 0) return { label: "Expected today", date: "", color: "text-emerald-600" }
  if (diff === 1) return { label: "Expected tomorrow", date: "", color: "text-amber-600" }
  return { label: "Expected by", date: formatDate(est.toISOString()), color: "text-[#2874F0]" }
}

const paymentStatusConfig: Record<string, { label: string; color: string; bg: string }> = {
  paid: { label: "Paid", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
  pending: { label: "Pending", color: "text-amber-700", bg: "bg-amber-50 border-amber-200" },
  partial: { label: "Partial", color: "text-blue-700", bg: "bg-blue-50 border-blue-200" },
  refunded: { label: "Refunded", color: "text-gray-600", bg: "bg-gray-50 border-gray-200" },
  failed: { label: "Failed", color: "text-red-700", bg: "bg-red-50 border-red-200" },
}

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [totalOrders, setTotalOrders] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [orderDetails, setOrderDetails] = useState<Record<number, OrderData>>({})
  const [loadingDetail, setLoadingDetail] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState<number | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: OrderData[]; total: number; totalPages: number }>(`/customer/orders?${params.toString()}`)
      setOrders(res.data as any)
      setTotalOrders(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setOrders([])
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await api.getCustomerDashboardStats() as { data: DashboardStats }
        setStats(res.data)
      } catch { /* ignore */ }
    }
    fetchStats()
  }, [])

  const fetchOrderDetail = useCallback(async (orderId: number) => {
    if (orderDetails[orderId]) return
    setLoadingDetail(orderId)
    try {
      const res = await api.get<{ data: OrderData }>(`/customer/orders/${orderId}`)
      setOrderDetails((prev) => ({ ...prev, [orderId]: res.data as any }))
    } catch {
      // use list data
    } finally {
      setLoadingDetail(null)
    }
  }, [orderDetails])

  const toggleExpand = (orderId: number) => {
    if (expandedId === orderId) {
      setExpandedId(null)
    } else {
      setExpandedId(orderId)
      if (!orderDetails[orderId]) fetchOrderDetail(orderId)
    }
  }

  const handleCancel = async (id: number) => {
    setCancelling(id)
    try {
      await api.put(`/customer/orders/${id}/cancel`, { reason: "Customer requested cancellation" })
      toast("Order cancelled successfully")
      fetchOrders()
      setExpandedId(null)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to cancel order"
      toast(msg, "error")
    } finally {
      setCancelling(null)
    }
  }

  const pageActive = orders.filter((o) => ["pending", "confirmed", "processing", "shipped", "out_for_delivery"].includes(o.status)).length
  const pageDelivered = orders.filter((o) => ["delivered", "completed"].includes(o.status)).length
  const pageCancelled = orders.filter((o) => o.status === "cancelled").length

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Orders</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Track and manage all your orders</p>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Orders", value: stats?.totalOrders ?? totalOrders, icon: ShoppingBag, gradient: "from-blue-500 to-blue-600" },
          { label: "Active", value: stats?.activeOrders ?? pageActive, icon: Truck, gradient: "from-amber-500 to-orange-500" },
          { label: "Delivered", value: pageDelivered, icon: CheckCircle2, gradient: "from-emerald-500 to-green-500" },
          { label: "Cancelled", value: pageCancelled, icon: X, gradient: "from-red-400 to-red-500" },
        ].map((stat) => (
          <div key={stat.label} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${stat.gradient} p-4 text-white shadow-lg sm:p-5`}>
            <stat.icon className="absolute -right-1 -top-1 size-14 text-white/10" />
            <p className="text-2xl font-bold sm:text-3xl">{stat.value}</p>
            <p className="mt-0.5 text-[11px] font-medium text-white/70">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Payment Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-3 p-4">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50">
                <CircleDollarSign className="size-5 text-emerald-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-muted-foreground">Total Paid</p>
                <p className="text-lg font-bold tracking-tight">{formatCurrency(stats?.totalPayments.total ?? 0)}</p>
                <p className="text-[10px] text-muted-foreground">{(stats?.totalPayments.count ?? 0).toLocaleString("en-IN")} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-3 p-4">
              <div className="flex size-10 items-center justify-center rounded-xl bg-amber-50">
                <Clock className="size-5 text-amber-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-muted-foreground">COD</p>
                <p className="text-lg font-bold tracking-tight">{formatCurrency(stats?.codPayments.total ?? 0)}</p>
                <p className="text-[10px] text-muted-foreground">{(stats?.codPayments.count ?? 0).toLocaleString("en-IN")} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="flex items-center gap-3 p-4">
              <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50">
                <CreditCard className="size-5 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-muted-foreground">Card</p>
                <p className="text-lg font-bold tracking-tight">{formatCurrency(stats?.cardPayments.total ?? 0)}</p>
                <p className="text-[10px] text-muted-foreground">{(stats?.cardPayments.count ?? 0).toLocaleString("en-IN")} orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-300" />
          <Input
            placeholder="Search by order number..."
            className="h-10 rounded-xl border-gray-200 bg-white pl-9 text-sm shadow-sm focus:border-[#2874F0] focus:ring-[#2874F0]/10"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            onKeyDown={(e) => e.key === "Enter" && setPage(1)}
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
          {STATUS_ALL.map((s) => (
            <button
              key={s.value}
              onClick={() => { setStatusFilter(s.value); setPage(1) }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                statusFilter === s.value
                  ? "bg-[#2874F0] text-white shadow-md shadow-blue-500/20"
                  : "bg-white text-gray-500 border border-gray-200 hover:border-gray-300 hover:text-gray-700"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex gap-4">
                <div className="size-12 rounded-xl bg-gray-100" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 w-32 rounded-full bg-gray-100" />
                  <div className="h-3 w-48 rounded-full bg-gray-50" />
                  <div className="flex gap-2">
                    <div className="h-5 w-16 rounded-full bg-gray-100" />
                    <div className="h-5 w-20 rounded-full bg-gray-100" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gray-50">
              <Package className="size-8 text-gray-300" />
            </div>
            <p className="text-sm font-semibold text-gray-600">No orders found</p>
            <p className="mt-1 text-xs text-gray-400">{search || statusFilter ? "Try a different search or filter" : "Place an order to see it here"}</p>
            {!search && !statusFilter && (
              <Link to="/" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2874F0] px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-500/20 hover:bg-[#1a5dc8] transition-all">
                <ShoppingBag className="size-3.5" /> Shop Now
              </Link>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id
            const detail = orderDetails[order.id]
            const displayOrder = detail || order
            const isLoading = loadingDetail === order.id
            const delivery = getDeliveryInfo(order.created_at, order.status, order.expectedDeliveryDate, order.deliveredAt)
            const itemCount = order.items?.reduce((sum, item) => sum + item.quantity, 0) || 0
            const currentStep = ORDER_STEPS.indexOf(order.status)
            const payCfg = paymentStatusConfig[order.paymentStatus] || paymentStatusConfig.pending

            return (
              <Card key={order.id} className="border border-gray-100 shadow-sm overflow-hidden transition-all hover:shadow-md">
                {/* Order Header */}
                <button onClick={() => toggleExpand(order.id)} className="w-full text-left">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${statusIconColors[order.status] || "text-gray-500 bg-gray-100"}`}>
                        <Package className="size-5" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-gray-900">{order.orderNumber}</p>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-gray-400">
                              <span className="inline-flex items-center gap-1"><Calendar className="size-3" /> {formatDate(order.created_at)}</span>
                              <span>&middot;</span>
                              <span>{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadge[order.status] || "bg-gray-50 text-gray-600"}`}>
                              {order.status.replace(/_/g, " ")}
                            </span>
                            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold capitalize ${payCfg.bg} ${payCfg.color}`}>
                              {payCfg.label}
                            </span>
                          </div>
                        </div>

                        {/* Mini Progress */}
                        {currentStep >= 0 && (
                          <div className="flex items-center gap-0">
                            {ORDER_STEPS.map((step, i) => (
                              <div key={step} className="flex items-center">
                                <div className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${i <= currentStep ? (stepDotColors[step] || "bg-[#2874F0]") : "bg-gray-200"}`} />
                                {i < ORDER_STEPS.length - 1 && (
                                  <div className={`h-0.5 w-2 sm:w-4 md:w-6 lg:w-10 ${i < currentStep ? "bg-gray-300" : "bg-gray-100"}`} />
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <div className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold ${delivery.color} bg-gray-50`}>
                            <Truck className="size-3" />
                            {delivery.label} {delivery.date && `· ${delivery.date}`}
                          </div>
                          {order.paymentMethod && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-gray-50 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                              <CreditCard className="size-3" />
                              {order.paymentMethod === "cash_on_delivery" ? "COD" : order.paymentMethod === "card" ? "Card" : order.paymentMethod}
                            </span>
                          )}
                          <span className="text-sm font-extrabold text-gray-900">{formatCurrency(order.total)}</span>
                        </div>
                      </div>
                      <div className="shrink-0 pt-1 text-gray-300">
                        {isExpanded ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
                      </div>
                    </div>
                  </CardContent>
                </button>

                {/* Expanded Detail */}
                {isExpanded && (
                  <div className="border-t border-gray-100 bg-gradient-to-b from-gray-50/80 to-white">
                    {isLoading ? (
                      <div className="flex items-center justify-center py-10">
                        <div className="size-7 animate-spin rounded-full border-[3px] border-[#2874F0] border-t-transparent" />
                      </div>
                    ) : (
                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Status Timeline */}
                        {currentStep >= 0 && (
                          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <div className="flex items-center justify-between">
                              {ORDER_STEPS.map((step, i) => {
                                const isActive = i <= currentStep
                                const isCurrent = i === currentStep
                                return (
                                  <div key={step} className="flex items-center">
                                    <div className="flex flex-col items-center">
                                      <div className={`flex size-6 items-center justify-center rounded-full sm:size-7 transition-all ${
                                        isActive ? "bg-[#2874F0] text-white shadow-sm" : "bg-gray-100 text-gray-300"
                                      } ${isCurrent ? "ring-4 ring-blue-100" : ""}`}>
                                        {isActive ? <CheckCircle2 className="size-3 sm:size-3.5" /> : <span className="text-[8px] font-bold">{i + 1}</span>}
                                      </div>
                                      <span className={`mt-1.5 text-[7px] font-semibold sm:text-[8px] md:text-[9px] text-center leading-tight max-w-[40px] ${
                                        isActive ? "text-gray-700" : "text-gray-300"
                                      }`}>{step === "out_for_delivery" ? "Out for Delivery" : step.charAt(0).toUpperCase() + step.slice(1)}</span>
                                    </div>
                                    {i < ORDER_STEPS.length - 1 && (
                                      <div className={`mx-0.5 h-0.5 w-1 sm:w-2 md:w-4 lg:w-8 ${i < currentStep ? "bg-[#2874F0]" : "bg-gray-100"}`} />
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {/* Order & Delivery Info */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Order Date</p>
                            <p className="mt-1 text-xs font-bold text-gray-900">{formatDate(displayOrder.created_at)}</p>
                          </div>
                          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Payment</p>
                            <div className="mt-1 flex items-center gap-1.5">
                              <span className={`text-xs font-bold capitalize ${payCfg.color}`}>{payCfg.label}</span>
                              {order.paymentMethod && (
                                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-medium text-gray-500 capitalize">
                                  {order.paymentMethod === "cash_on_delivery" ? "COD" : order.paymentMethod}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {displayOrder.deliveredAt && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-500">Delivered On</p>
                            <p className="mt-1 text-xs font-bold text-emerald-700">{formatDate(displayOrder.deliveredAt)}</p>
                          </div>
                        )}
                        {!displayOrder.deliveredAt && displayOrder.expectedDeliveryDate && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-amber-500">Expected Delivery</p>
                            <p className="mt-1 text-xs font-bold text-amber-700">{formatDate(displayOrder.expectedDeliveryDate)}</p>
                          </div>
                        )}

                        {/* Items */}
                        {displayOrder.items && displayOrder.items.length > 0 && (
                          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <p className="mb-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              <Box className="size-3" /> Items ({displayOrder.items.length})
                            </p>
                            <div className="space-y-2">
                              {displayOrder.items.map((item, i) => (
                                <div key={i} className="flex items-center gap-3 rounded-lg bg-gray-50/80 p-3">
                                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm border border-gray-100">
                                    {item.image ? (
                                      <img src={item.image} alt={item.name} className="size-8 rounded-lg object-contain" />
                                    ) : (
                                      <Package className="size-5 text-gray-300" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-semibold text-gray-900 truncate">{item.name}</p>
                                    <p className="text-[10px] text-gray-400">
                                      Qty: {item.quantity} {item.sku && <span className="text-gray-300">&middot; {item.sku}</span>}
                                    </p>
                                  </div>
                                  <p className="text-xs font-bold text-gray-900 shrink-0">{formatCurrency(item.price * item.quantity)}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Price Breakdown */}
                        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                          <p className="mb-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            <IndianRupee className="size-3" /> Payment Summary
                          </p>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between"><span className="text-gray-400">Subtotal</span><span className="font-medium">{formatCurrency(displayOrder.subtotal || displayOrder.total)}</span></div>
                            {displayOrder.deliveryFee !== undefined && displayOrder.deliveryFee > 0 && (
                              <div className="flex justify-between"><span className="text-gray-400">Delivery</span><span className="font-medium">{formatCurrency(displayOrder.deliveryFee)}</span></div>
                            )}
                            {displayOrder.deliveryFee === 0 && (
                              <div className="flex justify-between"><span className="text-gray-400">Delivery</span><span className="font-semibold text-emerald-600">FREE</span></div>
                            )}
                            {displayOrder.packagingFee ? (
                              <div className="flex justify-between"><span className="text-gray-400">Packaging</span><span className="font-medium">{formatCurrency(displayOrder.packagingFee)}</span></div>
                            ) : null}
                            {displayOrder.couponDiscount && displayOrder.couponDiscount > 0 && (
                              <div className="flex justify-between"><span className="text-gray-400">Coupon ({displayOrder.couponCode})</span><span className="font-semibold text-emerald-600">-{formatCurrency(displayOrder.couponDiscount)}</span></div>
                            )}
                            {displayOrder.discount && displayOrder.discount > 0 && (
                              <div className="flex justify-between"><span className="text-gray-400">Discount</span><span className="font-semibold text-emerald-600">-{formatCurrency(displayOrder.discount)}</span></div>
                            )}
                            <div className="h-px bg-gray-100" />
                            <div className="flex justify-between">
                              <span className="font-bold text-gray-900">Total</span>
                              <span className="text-base font-extrabold text-gray-900">{formatCurrency(displayOrder.total)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Shipping Address */}
                        {displayOrder.shippingAddress && (
                          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              <MapPin className="size-3" /> Shipping Address
                            </p>
                            <p className="text-xs font-medium text-gray-700 leading-relaxed">
                              {typeof displayOrder.shippingAddress === "string"
                                ? displayOrder.shippingAddress
                                : [displayOrder.shippingAddress.name, displayOrder.shippingAddress.addressLine1, displayOrder.shippingAddress.city, displayOrder.shippingAddress.state, displayOrder.shippingAddress.postalCode].filter(Boolean).join(", ")}
                            </p>
                          </div>
                        )}

                        {/* Seller */}
                        {(displayOrder.clientName || displayOrder.client?.name) && (
                          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              <ShieldCheck className="size-3" /> Sold by
                            </p>
                            <p className="text-xs font-semibold text-gray-900">{displayOrder.clientName || displayOrder.client?.name}</p>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex gap-2">
                          {["pending", "confirmed"].includes(order.status) && (
                            <Button
                              variant="outline"
                              className="flex-1 rounded-xl border-red-200 text-red-500 text-xs font-semibold hover:bg-red-50 hover:border-red-300"
                              onClick={() => handleCancel(order.id)}
                              disabled={cancelling === order.id}
                            >
                              {cancelling === order.id ? (
                                <span className="flex items-center gap-1.5"><span className="size-3.5 animate-spin rounded-full border-2 border-red-400 border-t-transparent" /> Cancelling...</span>
                              ) : (
                                <span className="flex items-center gap-1.5"><X className="size-3.5" /> Cancel Order</span>
                              )}
                            </Button>
                          )}
                          <Link to="/customer/dashboard/tracking" className="flex-1">
                            <Button variant="outline" className="w-full rounded-xl border-[#2874F0]/30 text-[#2874F0] text-xs font-semibold hover:bg-[#2874F0]/5">
                              <Truck className="mr-1.5 size-3.5" /> Track Order
                            </Button>
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            )
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg text-xs"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span className="text-xs text-gray-500 font-medium">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg text-xs"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
