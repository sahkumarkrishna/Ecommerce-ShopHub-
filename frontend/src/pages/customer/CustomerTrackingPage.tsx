import { useEffect, useState, useCallback, useRef } from "react"
import { Link } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import {
  Truck, Package, CheckCircle2, Clock, ChevronDown, ChevronUp,
  Calendar, CircleDot, ArrowRight, ShoppingBag, Zap, RefreshCw,
  CreditCard, MapPin, Home, RotateCcw,
} from "lucide-react"

interface OrderItem {
  product_id: number
  name: string
  sku?: string
  price: number
  quantity: number
  total: number
}

interface OrderOption {
  id: number
  orderNumber: string
  status: string
  total: number
  paymentMethod?: string
  paymentStatus?: string
  trackingNumber?: string
  shippingAddress?: any
  created_at: string
  expectedDeliveryDate?: string
  deliveredAt?: string
  items?: OrderItem[]
}

interface TrackingEvent {
  id: number
  event: string
  status: string
  title: string
  description?: string
  trackingNumber?: string
  created_at: string
}

const statusSteps = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "completed"]
const statusLabels: Record<string, string> = {
  pending: "Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  completed: "Completed",
}

const statusDotColors: Record<string, string> = {
  pending: "bg-gray-400",
  confirmed: "bg-blue-500",
  processing: "bg-amber-500",
  packed: "bg-orange-500",
  shipped: "bg-violet-500",
  out_for_delivery: "bg-cyan-500",
  delivered: "bg-emerald-500",
  completed: "bg-emerald-600",
  cancelled: "bg-red-500",
}

const statusBg: Record<string, string> = {
  pending: "bg-gray-50 border-gray-200 text-gray-600",
  confirmed: "bg-blue-50 border-blue-200 text-blue-700",
  processing: "bg-amber-50 border-amber-200 text-amber-700",
  packed: "bg-orange-50 border-orange-200 text-orange-700",
  shipped: "bg-violet-50 border-violet-200 text-violet-700",
  out_for_delivery: "bg-cyan-50 border-cyan-200 text-cyan-700",
  delivered: "bg-emerald-50 border-emerald-200 text-emerald-700",
  completed: "bg-emerald-50 border-emerald-200 text-emerald-700",
  cancelled: "bg-red-50 border-red-200 text-red-700",
}

const nextStepHint: Record<string, { label: string }> = {
  pending: { label: "Awaiting confirmation from seller" },
  confirmed: { label: "Order will be processed next" },
  processing: { label: "Package is being prepared" },
  shipped: { label: "In transit to your city" },
  out_for_delivery: { label: "Out for final delivery" },
}

interface TrackingData {
  orderStatus: string
  trackingNumber: string
  created_at?: string
  expectedDeliveryDate?: string
  shippedAt?: string
  deliveredAt?: string
  total?: number
  shippingAddress?: any
  events: TrackingEvent[]
}

const POLL_INTERVAL = 15000

function formatDate(dateStr?: string): string {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return ""
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

function getEstimatedDelivery(orderDate: string): Date {
  const d = new Date(orderDate)
  d.setDate(d.getDate() + 3)
  return d
}

function getDeliveryLabel(orderDate: string, status: string, expectedDate?: string): { text: string; subtext: string; color: string } {
  if (status === "delivered" || status === "completed") return { text: "Delivered", subtext: "Package has been delivered", color: "text-emerald-600" }
  if (status === "cancelled") return { text: "Cancelled", subtext: "Order has been cancelled", color: "text-red-500" }
  if (expectedDate) {
    const est = new Date(expectedDate)
    const today = new Date()
    const diffDays = Math.ceil((est.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays <= 0) return { text: "Today", subtext: "Expected today", color: "text-emerald-600" }
    if (diffDays === 1) return { text: "Tomorrow", subtext: "Expected tomorrow", color: "text-amber-600" }
    return { text: formatShortDate(expectedDate), subtext: `Expected in ${diffDays} days`, color: "text-blue-600" }
  }
  const est = getEstimatedDelivery(orderDate)
  const today = new Date()
  const diffDays = Math.ceil((est.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return { text: "Today", subtext: "Expected today", color: "text-emerald-600" }
  if (diffDays === 1) return { text: "Tomorrow", subtext: "Expected tomorrow", color: "text-amber-600" }
  return { text: formatShortDate(est.toISOString()), subtext: `Expected in ${diffDays} days`, color: "text-blue-600" }
}

function isOrderActive(status: string): boolean {
  return !["completed", "cancelled", "delivered"].includes(status)
}

function getTimeSince(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

export default function CustomerTrackingPage() {
  const [orders, setOrders] = useState<OrderOption[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [trackingData, setTrackingData] = useState<Record<number, TrackingData>>({})
  const [loadingTracking, setLoadingTracking] = useState<number | null>(null)
  const [polling, setPolling] = useState(false)
  const [newUpdate, setNewUpdate] = useState<string | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const prevStatuses = useRef<Record<number, string>>({})

  const fetchOrders = useCallback(async (isPoll = false) => {
    if (isPoll) setPolling(true)
    else setLoading(true)
    try {
      const res = await api.get<{ data: OrderOption[]; total: number }>("/customer/orders?limit=50")
      const newOrders = res.data as any

      if (isPoll) {
        for (const o of newOrders) {
          const old = prevStatuses.current[o.id]
          if (old && old !== o.status) {
            setNewUpdate(`Order ${o.orderNumber} updated to ${o.status.replace(/_/g, " ")}`)
            setTimeout(() => setNewUpdate(null), 5000)
            setTrackingData((prev) => {
              const copy = { ...prev }
              delete copy[o.id]
              return copy
            })
          }
        }
      }

      newOrders.forEach((o: OrderOption) => { prevStatuses.current[o.id] = o.status })
      setOrders(newOrders)

      if (!isPoll) {
        const firstTrackable = newOrders.find((o: OrderOption) => isOrderActive(o.status))
        if (firstTrackable) setExpandedId(firstTrackable.id)
      }
    } catch {
      if (!isPoll) {
        setOrders([])
      }
    } finally {
      setLoading(false)
      setPolling(false)
    }
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  useEffect(() => {
    pollRef.current = setInterval(() => {
      fetchOrders(true)
      for (const orderId of Object.keys(trackingData).map(Number)) {
        fetchTracking(orderId, true)
      }
    }, POLL_INTERVAL)
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [fetchOrders, trackingData])

  const fetchTracking = useCallback(async (orderId: number, silent = false) => {
    if (!silent) setLoadingTracking(orderId)
    try {
      const res = await api.get<{ data: { order: Record<string, unknown>; events: TrackingEvent[] } }>(`/tracking/customer/orders/${orderId}`)
      const d = res.data as any
      setTrackingData((prev) => ({
        ...prev,
        [orderId]: {
          orderStatus: d.order?.status || "",
          trackingNumber: d.order?.trackingNumber || "",
          created_at: d.order?.created_at,
          expectedDeliveryDate: d.order?.expectedDeliveryDate,
          shippedAt: d.order?.shippedAt,
          deliveredAt: d.order?.deliveredAt,
          total: d.order?.total,
          shippingAddress: d.order?.shippingAddress,
          events: d.events || [],
        },
      }))
    } catch {
      setTrackingData((prev) => ({
        ...prev,
        [orderId]: { orderStatus: "pending", trackingNumber: "", events: [] },
      }))
    } finally {
      setLoadingTracking(null)
    }
  }, [])

  const toggleExpand = (orderId: number) => {
    if (expandedId === orderId) {
      setExpandedId(null)
    } else {
      setExpandedId(orderId)
      if (!trackingData[orderId]) fetchTracking(orderId)
    }
  }

  const refreshOrder = (orderId: number) => {
    setTrackingData((prev) => {
      const copy = { ...prev }
      delete copy[orderId]
      return copy
    })
    fetchTracking(orderId)
  }

  const activeOrders = orders.filter(o => ["pending", "confirmed", "processing", "shipped", "out_for_delivery"].includes(o.status))
  const inTransitOrders = orders.filter(o => ["shipped", "out_for_delivery"].includes(o.status))
  const deliveredOrders = orders.filter(o => ["delivered", "completed"].includes(o.status))

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Track Orders</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Real-time tracking for all your orders</p>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex gap-4">
                <div className="size-12 rounded-xl bg-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-32 rounded-full bg-gray-100" />
                  <div className="h-3 w-48 rounded-full bg-gray-50" />
                  <div className="h-3 w-24 rounded-full bg-gray-50" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Track Orders</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Real-time tracking for all your orders</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {polling && <RefreshCw className="size-3.5 animate-spin text-[#2874F0]" />}
          <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[10px] font-bold text-emerald-700">LIVE</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-lg">
          <Truck className="absolute -right-1 -top-1 size-12 text-white/10" />
          <p className="text-2xl font-bold">{activeOrders.length}</p>
          <p className="text-[11px] font-medium text-white/70">Active</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 p-4 text-white shadow-lg">
          <Package className="absolute -right-1 -top-1 size-12 text-white/10" />
          <p className="text-2xl font-bold">{inTransitOrders.length}</p>
          <p className="text-[11px] font-medium text-white/70">In Transit</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-green-500 p-4 text-white shadow-lg">
          <CheckCircle2 className="absolute -right-1 -top-1 size-12 text-white/10" />
          <p className="text-2xl font-bold">{deliveredOrders.length}</p>
          <p className="text-[11px] font-medium text-white/70">Delivered</p>
        </div>
      </div>

      {newUpdate && (
        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-700 animate-in slide-in-from-top-2">
          <Zap className="size-3.5" />
          {newUpdate}
        </div>
      )}

      {orders.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gray-50">
              <Package className="size-8 text-gray-300" />
            </div>
            <p className="text-sm font-semibold text-gray-600">No orders to track</p>
            <p className="mt-1 text-xs text-gray-400">Place an order to see tracking updates here</p>
            <Link to="/" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2874F0] px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-500/20 hover:bg-[#1a5dc8] transition-all">
              <ShoppingBag className="size-3.5" /> Shop Now
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id
            const tracking = trackingData[order.id]
            const currentStatus = tracking?.orderStatus || order.status
            const currentStepIndex = statusSteps.indexOf(currentStatus)
            const isLoading = loadingTracking === order.id
            const orderDate = tracking?.created_at || order.created_at
            const deliveryInfo = getDeliveryLabel(orderDate, currentStatus, order.expectedDeliveryDate || tracking?.expectedDeliveryDate)
            const active = isOrderActive(currentStatus)
            const hint = nextStepHint[currentStatus]

            return (
              <Card key={order.id} className={`border shadow-sm overflow-hidden transition-all hover:shadow-md ${active ? "border-gray-200" : "border-gray-100 opacity-80"}`}>
                <button onClick={() => toggleExpand(order.id)} className="w-full text-left">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className={`relative flex size-11 shrink-0 items-center justify-center rounded-xl ${statusBg[currentStatus] || "bg-gray-50 border-gray-200 text-gray-500"}`}>
                        <Package className="size-5" />
                        {active && (
                          <span className="absolute -right-1 -top-1 flex size-2.5">
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-gray-900">{order.orderNumber}</p>
                            <div className="mt-1 flex items-center gap-3 text-[11px] text-gray-400">
                              <span className="inline-flex items-center gap-1"><Calendar className="size-3" /> {formatDate(orderDate)}</span>
                              {order.total && <span className="font-medium text-gray-600">₹{order.total.toLocaleString()}</span>}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBg[currentStatus] || "bg-gray-50 text-gray-600"}`}>
                              {currentStatus.replace(/_/g, " ")}
                            </span>
                            {order.paymentMethod && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[9px] font-semibold text-gray-500">
                                <CreditCard className="size-2.5" />
                                {order.paymentMethod === "cash_on_delivery" ? "COD" : order.paymentMethod === "card" ? "Card" : order.paymentMethod}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mini progress dots */}
                        <div className="flex items-center gap-0">
                          {statusSteps.map((step, i) => (
                            <div key={step} className="flex items-center">
                              <div className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 transition-all duration-500 ${
                                i <= currentStepIndex ? (statusDotColors[step] || "bg-[#2874F0]") : "bg-gray-200"
                              } ${i === currentStepIndex ? "scale-125" : ""}`} />
                              {i < statusSteps.length - 1 && (
                                <div className={`h-0.5 w-2 sm:w-4 md:w-6 lg:w-10 transition-all duration-500 ${
                                  i < currentStepIndex ? "bg-gray-300" : "bg-gray-100"
                                }`} />
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold ${deliveryInfo.color} bg-gray-50`}>
                            <Truck className="size-3" />
                            {deliveryInfo.text} {deliveryInfo.subtext && `· ${deliveryInfo.subtext}`}
                          </div>
                          <span className="text-sm font-extrabold text-gray-900">₹{order.total.toLocaleString()}</span>
                        </div>

                        {active && hint && (
                          <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                            <span className="inline-flex size-1.5 rounded-full bg-amber-400 animate-pulse" />
                            {hint.label}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 pt-1 text-gray-300">
                        {isExpanded ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
                      </div>
                    </div>
                  </CardContent>
                </button>

                {isExpanded && (
                  <div className="border-t border-gray-100 bg-gradient-to-b from-gray-50/80 to-white">
                    {isLoading ? (
                      <div className="flex items-center justify-center py-10">
                        <div className="size-7 animate-spin rounded-full border-[3px] border-[#2874F0] border-t-transparent" />
                      </div>
                    ) : tracking ? (
                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Info cards row */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Order Date</p>
                            <p className="mt-1 text-xs font-bold text-gray-900">{formatDate(orderDate)}</p>
                          </div>
                          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                              {["delivered", "completed"].includes(currentStatus) ? "Delivered On" : "Expected By"}
                            </p>
                            <p className={`mt-1 text-xs font-bold ${deliveryInfo.color}`}>
                              {["delivered", "completed"].includes(currentStatus)
                                ? formatDate(tracking.deliveredAt)
                                : formatDate(tracking.expectedDeliveryDate || getEstimatedDelivery(orderDate).toISOString())}
                            </p>
                          </div>
                        </div>

                        {/* Shipping Address */}
                        {(tracking.shippingAddress || order.shippingAddress) && (
                          <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                            <div className="flex items-start gap-2">
                              <MapPin className="size-3.5 text-gray-400 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Delivering to</p>
                                <p className="mt-0.5 text-xs font-medium text-gray-700 leading-relaxed">
                                  {(() => {
                                    const addr = tracking.shippingAddress || order.shippingAddress
                                    if (typeof addr === "string") return addr
                                    return [addr.name, addr.addressLine1, addr.city, addr.state, addr.postalCode].filter(Boolean).join(", ")
                                  })()}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Progress stepper */}
                        {currentStepIndex >= 0 && (
                          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <div className="flex items-center justify-between">
                              {statusSteps.map((step, i) => {
                                const isCompleted = i <= currentStepIndex
                                const isCurrent = i === currentStepIndex
                                const isNext = i === currentStepIndex + 1
                                return (
                                  <div key={step} className="flex items-center">
                                    <div className="flex flex-col items-center">
                                      <div className={`flex size-7 items-center justify-center rounded-full sm:size-8 transition-all duration-300 ${
                                        isCompleted
                                          ? `${statusDotColors[step] || "bg-[#2874F0]"} text-white shadow-sm`
                                          : isNext
                                            ? "bg-gray-100 text-gray-400 border-2 border-dashed border-gray-300"
                                            : "bg-gray-100 text-gray-300"
                                      } ${isCurrent ? "ring-4 ring-offset-1 " + (statusDotColors[step] || "bg-[#2874F0]").replace("bg-", "ring-") + "/20 scale-110" : ""}`}>
                                        {isCompleted ? (
                                          <CheckCircle2 className="size-3.5 sm:size-4" />
                                        ) : isNext ? (
                                          <span className="text-[9px] font-bold text-gray-400 animate-pulse">{i + 1}</span>
                                        ) : (
                                          <span className="text-[9px] font-bold">{i + 1}</span>
                                        )}
                                      </div>
                                      <span className={`mt-1.5 text-[7px] font-semibold sm:text-[8px] md:text-[9px] text-center leading-tight ${
                                        isCompleted ? "text-gray-700" : isNext ? "text-gray-500" : "text-gray-300"
                                      }`}>{statusLabels[step] || step}</span>
                                      {isNext && active && (
                                        <span className="mt-0.5 text-[6px] font-bold text-amber-500 uppercase">next</span>
                                      )}
                                    </div>
                                    {i < statusSteps.length - 1 && (
                                      <div className={`mx-0.5 h-0.5 w-1 sm:w-2 md:w-4 lg:w-8 transition-all duration-500 ${
                                        i < currentStepIndex ? "bg-gray-300" : "bg-gray-100"
                                      }`} />
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {/* Next step hint */}
                        {active && hint && (
                          <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-3">
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-100">
                              <Clock className="size-3.5 text-amber-600" />
                            </div>
                            <div>
                              <p className="text-[11px] font-bold text-amber-800">Next: {statusLabels[statusSteps[currentStepIndex + 1]] || "Delivered"}</p>
                              <p className="text-[10px] text-amber-600">{hint.label}</p>
                            </div>
                          </div>
                        )}

                        {/* Timeline */}
                        {tracking.events.length > 0 ? (
                          <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Tracking History</p>
                              <button
                                onClick={(e) => { e.stopPropagation(); refreshOrder(order.id) }}
                                className="flex items-center gap-1 text-[10px] font-semibold text-[#2874F0] hover:underline"
                              >
                                <RefreshCw className="size-3" /> Refresh
                              </button>
                            </div>
                            <div className="space-y-0">
                              {[...tracking.events].reverse().map((event, i) => (
                                <div key={event.id} className="flex gap-3">
                                  <div className="flex flex-col items-center">
                                    <div className={`flex size-6 shrink-0 items-center justify-center rounded-full sm:size-7 ${
                                      i === 0 ? "bg-[#2874F0] text-white shadow-sm" : "bg-gray-100 text-gray-400"
                                    }`}>
                                      {i === 0 ? <CircleDot className="size-3" /> : <Clock className="size-3" />}
                                    </div>
                                    {i < tracking.events.length - 1 && <div className="mt-1 w-px flex-1 bg-gray-200 min-h-[24px]" />}
                                  </div>
                                  <div className="min-w-0 flex-1 pb-3">
                                    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                                      <p className={`text-xs ${i === 0 ? "font-bold text-gray-900" : "font-medium text-gray-600"}`}>{event.title}</p>
                                      <div className="flex items-center gap-2">
                                        <span className="text-[9px] text-gray-300">{getTimeSince(event.created_at)}</span>
                                        <p className="text-[10px] text-gray-400 whitespace-nowrap">{formatDateTime(event.created_at)}</p>
                                      </div>
                                    </div>
                                    {event.description && <p className="mt-0.5 text-[11px] text-gray-400 leading-relaxed">{event.description}</p>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-gray-200 py-6 text-center">
                            <Clock className="mx-auto mb-2 size-6 text-gray-300" />
                            <p className="text-xs text-gray-400">No tracking events yet</p>
                            <p className="mt-0.5 text-[10px] text-gray-300">Updates will appear here once your order moves</p>
                          </div>
                        )}

                        {/* Tracking number */}
                        {tracking.trackingNumber && (
                          <a
                            href={`https://www.google.com/search?q=${encodeURIComponent(tracking.trackingNumber + " tracking")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 rounded-xl border border-[#2874F0]/20 bg-[#2874F0]/5 py-2.5 text-xs font-semibold text-[#2874F0] transition-all hover:bg-[#2874F0]/10"
                          >
                            <Home className="size-3.5" />
                            Track on courier website — {tracking.trackingNumber}
                            <ArrowRight className="size-3.5" />
                          </a>
                        )}

                        {/* Return Policy for delivered orders */}
                        {["delivered", "completed"].includes(currentStatus) && order.items && order.items.length > 0 && (
                          <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50 p-4 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <RotateCcw className="size-4 text-emerald-600" />
                              <p className="text-xs font-bold text-emerald-800">Create Return Policy</p>
                            </div>
                            <div className="space-y-2">
                              {order.items.map((item) => (
                                <div key={item.product_id} className="flex items-center justify-between rounded-lg bg-white border border-gray-100 p-2.5">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[11px] font-semibold text-gray-800 truncate">{item.name}</p>
                                    <p className="text-[9px] text-gray-400">ID: {item.product_id} · ₹{item.price.toLocaleString()}</p>
                                  </div>
                                  <Link
                                    to={`/customer/dashboard/return-policies?productId=${item.product_id}`}
                                    className="shrink-0 ml-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm hover:bg-emerald-700 transition-colors"
                                  >
                                    <RotateCcw className="size-3" />
                                    Return
                                  </Link>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-xs text-gray-400">Loading tracking...</div>
                    )}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
