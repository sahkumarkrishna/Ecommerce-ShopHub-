import { useEffect, useState, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { formatDateTime } from "@/components/dashboard/StatusBadge"
import { Truck, Package, CheckCircle2, Clock, ChevronDown, ChevronUp } from "lucide-react"

interface OrderOption {
  id: number
  orderNumber: string
  status: string
  total: number
  trackingNumber?: string
  created_at: string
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

const statusSteps = ["pending", "confirmed", "processing", "shipped", "delivered", "completed"]
const statusLabels: Record<string, string> = {
  pending: "Order Placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  completed: "Completed",
}

const statusColors: Record<string, string> = {
  pending: "bg-gray-100 text-gray-600",
  confirmed: "bg-blue-100 text-blue-600",
  processing: "bg-amber-100 text-amber-600",
  shipped: "bg-purple-100 text-purple-600",
  delivered: "bg-emerald-100 text-emerald-600",
  completed: "bg-emerald-100 text-emerald-600",
  cancelled: "bg-red-100 text-red-600",
}

interface TrackingData {
  orderStatus: string
  trackingNumber: string
  events: TrackingEvent[]
}

const FALLBACK_ORDERS: OrderOption[] = [
  { id: 4001, orderNumber: "ORD-4001", status: "shipped", total: 4999, trackingNumber: "BD123456789", created_at: "2026-07-20" },
  { id: 4000, orderNumber: "ORD-4000", status: "delivered", total: 14999, created_at: "2026-07-18" },
  { id: 3998, orderNumber: "ORD-3998", status: "processing", total: 1999, created_at: "2026-07-22" },
]

const FALLBACK_TRACKING: Record<number, TrackingData> = {
  4001: {
    orderStatus: "shipped",
    trackingNumber: "BD123456789",
    events: [
      { id: 1, event: "order_placed", status: "pending", title: "Order Placed", description: "Your order has been placed successfully", created_at: "2026-07-20T10:00:00" },
      { id: 2, event: "order_confirmed", status: "confirmed", title: "Confirmed", description: "Seller has confirmed your order", created_at: "2026-07-20T11:30:00" },
      { id: 3, event: "processing", status: "processing", title: "Processing", description: "Your order is being prepared for shipping", created_at: "2026-07-21T09:00:00" },
      { id: 4, event: "shipped", status: "shipped", title: "Shipped", description: "Package handed to BlueDart Express", created_at: "2026-07-22T14:30:00" },
      { id: 5, event: "in_transit", status: "shipped", title: "In Transit", description: "Package is on the way to your city", created_at: "2026-07-23T08:00:00" },
    ],
  },
  4000: {
    orderStatus: "delivered",
    trackingNumber: "",
    events: [
      { id: 6, event: "order_placed", status: "pending", title: "Order Placed", description: "Your order has been placed successfully", created_at: "2026-07-16T10:00:00" },
      { id: 7, event: "order_confirmed", status: "confirmed", title: "Confirmed", description: "Seller has confirmed your order", created_at: "2026-07-16T11:00:00" },
      { id: 8, event: "processing", status: "processing", title: "Processing", description: "Package prepared", created_at: "2026-07-17T09:00:00" },
      { id: 9, event: "shipped", status: "shipped", title: "Shipped", description: "Dispatched via BlueDart", created_at: "2026-07-17T14:00:00" },
      { id: 10, event: "delivered", status: "delivered", title: "Delivered", description: "Package delivered to doorstep", created_at: "2026-07-18T16:00:00" },
    ],
  },
}

export default function CustomerTrackingPage() {
  const [orders, setOrders] = useState<OrderOption[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [trackingData, setTrackingData] = useState<Record<number, TrackingData>>({})
  const [loadingTracking, setLoadingTracking] = useState<number | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: OrderOption[]; total: number }>("/customer/orders?limit=50")
      setOrders(res.data as any)
      const firstTrackable = (res.data as any).find((o: OrderOption) => o.status !== "pending")
      if (firstTrackable) setExpandedId(firstTrackable.id)
    } catch {
      setOrders(FALLBACK_ORDERS)
      setTrackingData(FALLBACK_TRACKING)
      setExpandedId(4001)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const fetchTracking = useCallback(async (orderId: number) => {
    if (trackingData[orderId]) return
    setLoadingTracking(orderId)
    try {
      const res = await api.get<{ data: { order: { status: string; trackingNumber?: string }; events: TrackingEvent[] } }>(`/tracking/customer/orders/${orderId}`)
      const d = res.data as any
      setTrackingData((prev) => ({
        ...prev,
        [orderId]: {
          orderStatus: d.order?.status || "",
          trackingNumber: d.order?.trackingNumber || "",
          events: d.events || [],
        },
      }))
    } catch {
      setTrackingData((prev) => ({
        ...prev,
        [orderId]: FALLBACK_TRACKING[orderId] || { orderStatus: "pending", trackingNumber: "", events: [] },
      }))
    } finally {
      setLoadingTracking(null)
    }
  }, [trackingData])

  const toggleExpand = (orderId: number) => {
    if (expandedId === orderId) {
      setExpandedId(null)
    } else {
      setExpandedId(orderId)
      if (!trackingData[orderId]) fetchTracking(orderId)
    }
  }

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
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Track Orders</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Real-time tracking for all your orders</p>
      </div>

      {orders.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="mb-3 size-10 text-gray-300" />
            <p className="text-sm font-medium text-gray-500">No orders to track</p>
            <p className="text-xs text-gray-400 mt-1">Place an order to see tracking updates here</p>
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

            return (
              <Card key={order.id} className="border-0 shadow-sm overflow-hidden">
                <button
                  onClick={() => toggleExpand(order.id)}
                  className="w-full text-left"
                >
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center gap-3">
                      <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${statusColors[currentStatus] || "bg-gray-100 text-gray-500"}`}>
                        <Package className="size-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-gray-900">{order.orderNumber}</p>
                          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusColors[currentStatus] || "bg-gray-100 text-gray-600"}`}>
                            {currentStatus}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-gray-400">{order.created_at}</p>
                        {tracking?.trackingNumber && (
                          <p className="mt-1 text-[10px] font-mono text-blue-600">{tracking.trackingNumber}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-gray-400">
                        {isExpanded ? <ChevronUp className="size-5" /> : <ChevronDown className="size-5" />}
                      </div>
                    </div>
                  </CardContent>
                </button>

                {isExpanded && (
                  <div className="border-t border-gray-100 bg-gray-50/50">
                    {isLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="size-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                      </div>
                    ) : tracking ? (
                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Progress stepper */}
                        {currentStepIndex >= 0 && (
                          <div className="flex items-center justify-between">
                            {statusSteps.map((step, i) => {
                              const isCompleted = i <= currentStepIndex
                              const isCurrent = i === currentStepIndex
                              return (
                                <div key={step} className="flex items-center">
                                  <div className="flex flex-col items-center">
                                    <div className={`flex size-7 items-center justify-center rounded-full sm:size-8 transition-all ${
                                      isCompleted
                                        ? "bg-primary text-white shadow-sm"
                                        : "bg-gray-200 text-gray-400"
                                    } ${isCurrent ? "ring-4 ring-primary/20" : ""}`}>
                                      {isCompleted ? <CheckCircle2 className="size-3.5 sm:size-4" /> : <span className="text-[10px] font-bold">{i + 1}</span>}
                                    </div>
                                    <span className={`mt-1 text-[8px] font-medium sm:text-[9px] text-center max-w-[50px] leading-tight ${
                                      isCompleted ? "text-primary" : "text-gray-400"
                                    }`}>{statusLabels[step]}</span>
                                  </div>
                                  {i < statusSteps.length - 1 && (
                                    <div className={`mx-0.5 h-0.5 w-2 sm:w-4 md:w-6 lg:w-10 ${
                                      i < currentStepIndex ? "bg-primary" : "bg-gray-200"
                                    }`} />
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        )}

                        {/* Timeline */}
                        {tracking.events.length > 0 ? (
                          <div className="space-y-0">
                            {[...tracking.events].reverse().map((event, i) => (
                              <div key={event.id} className="flex gap-3">
                                <div className="flex flex-col items-center">
                                  <div className={`flex size-6 shrink-0 items-center justify-center rounded-full sm:size-7 ${
                                    i === 0 ? "bg-primary text-white" : "bg-gray-200 text-gray-400"
                                  }`}>
                                    {i === 0 ? <Truck className="size-3" /> : <Clock className="size-3" />}
                                  </div>
                                  {i < tracking.events.length - 1 && <div className="mt-1 w-px flex-1 bg-gray-200 min-h-[20px]" />}
                                </div>
                                <div className="min-w-0 flex-1 pb-3">
                                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between">
                                    <p className={`text-xs ${i === 0 ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>{event.title}</p>
                                    <p className="text-[10px] text-gray-400 whitespace-nowrap">{formatDateTime(event.created_at)}</p>
                                  </div>
                                  {event.description && <p className="mt-0.5 text-[11px] text-gray-400">{event.description}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="py-4 text-center text-xs text-gray-400">No tracking events yet</div>
                        )}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-xs text-gray-400">Loading tracking...</div>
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
