import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import { Button } from "@/components/ui/button"
import Modal from "@/components/dashboard/Modal"
import { api } from "@/lib/api"
import {
  Search, Activity, Package, ShoppingCart, Clock, Eye,
  MapPin, Hash, RefreshCw,
  AlertTriangle, CheckCircle2, Info, Zap, User, X,
} from "lucide-react"

const INPUT =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface TrackingEvent {
  id: number
  entityType: string
  entityId: number
  order_id?: number
  product_id?: number
  client_id?: number
  fieldSalesOfficer_id?: number
  customer_id?: number
  event: string
  status: string
  title: string
  description?: string
  trackingNumber?: string
  location_city?: string
  location_state?: string
  location_country?: string
  metadata?: Record<string, unknown>
  performedBy_id?: number
  performedByRole?: string
  isPublic?: boolean
  created_at: string
  order?: { orderNumber: string } | null
  product?: { name: string } | null
  performedBy?: { name: string } | null
}

const EVENT_CONFIG: Record<string, { icon: typeof Activity; color: string; bg: string; dot: string }> = {
  order_placed: { icon: ShoppingCart, color: "text-blue-700", bg: "bg-blue-50 border-blue-200", dot: "bg-blue-500" },
  order_confirmed: { icon: CheckCircle2, color: "text-indigo-700", bg: "bg-indigo-50 border-indigo-200", dot: "bg-indigo-500" },
  order_shipped: { icon: Package, color: "text-violet-700", bg: "bg-violet-50 border-violet-200", dot: "bg-violet-500" },
  order_delivered: { icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  order_cancelled: { icon: AlertTriangle, color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
  payment_received: { icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  payment_failed: { icon: AlertTriangle, color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
  product_approved: { icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  product_rejected: { icon: AlertTriangle, color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
  product_tracking: { icon: Package, color: "text-cyan-700", bg: "bg-cyan-50 border-cyan-200", dot: "bg-cyan-500" },
  order_tracking: { icon: Package, color: "text-cyan-700", bg: "bg-cyan-50 border-cyan-200", dot: "bg-cyan-500" },
  refund_processed: { icon: RefreshCw, color: "text-amber-700", bg: "bg-amber-50 border-amber-200", dot: "bg-amber-500" },
  return_approved: { icon: CheckCircle2, color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  return_rejected: { icon: AlertTriangle, color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
  system: { icon: Info, color: "text-gray-700", bg: "bg-gray-50 border-gray-200", dot: "bg-gray-500" },
  custom: { icon: Zap, color: "text-purple-700", bg: "bg-purple-50 border-purple-200", dot: "bg-purple-500" },
  product_updated: { icon: Package, color: "text-blue-700", bg: "bg-blue-50 border-blue-200", dot: "bg-blue-500" },
  review_posted: { icon: Info, color: "text-pink-700", bg: "bg-pink-50 border-pink-200", dot: "bg-pink-500" },
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; dot: string }> = {
  info: { color: "text-blue-700", bg: "bg-blue-50 border-blue-200", dot: "bg-blue-500" },
  success: { color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", dot: "bg-emerald-500" },
  warning: { color: "text-amber-700", bg: "bg-amber-50 border-amber-200", dot: "bg-amber-500" },
  error: { color: "text-red-700", bg: "bg-red-50 border-red-200", dot: "bg-red-500" },
}

function getEventConfig(event: string) {
  return EVENT_CONFIG[event] || { icon: Activity, color: "text-gray-700", bg: "bg-gray-50 border-gray-200", dot: "bg-gray-500" }
}

function getStatusConfig(status: string) {
  return STATUS_CONFIG[status] || STATUS_CONFIG.info
}

function getTimeSince(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
}

function formatLocation(event: TrackingEvent): string {
  const parts = [event.location_city, event.location_state, event.location_country].filter(Boolean)
  return parts.join(", ") || ""
}

export default function ClientTrackingPage() {
  const [events, setEvents] = useState<TrackingEvent[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewEvent, setViewEvent] = useState<TrackingEvent | null>(null)

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (typeFilter) params.set("entityType", typeFilter)
      if (statusFilter) params.set("status", statusFilter)
      const res = (await api.get(`/tracking?${params.toString()}`)) as any
      setEvents(res.data || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch {
      setEvents([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, typeFilter, statusFilter])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const orderEvents = events.filter((e) => e.entityType === "order").length
  const productEvents = events.filter((e) => e.entityType === "product").length
  const recentEvents = events.filter((e) => {
    const d = new Date(e.created_at)
    const now = new Date()
    return now.getTime() - d.getTime() < 24 * 60 * 60 * 1000
  }).length

  const columns: Column<TrackingEvent>[] = [
    {
      key: "event",
      label: "Event",
      render: (t) => {
        const cfg = getEventConfig(t.event)
        const Icon = cfg.icon
        return (
          <div className="flex items-center gap-2.5">
            <div className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${cfg.bg} border`}>
              <Icon className={`size-4 ${cfg.color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate max-w-[180px]">{t.title || t.event.replace(/_/g, " ")}</p>
              <p className="text-[10px] text-muted-foreground capitalize">{t.event.replace(/_/g, " ")}</p>
            </div>
          </div>
        )
      },
    },
    {
      key: "entityType",
      label: "Type",
      render: (t) => {
        const isOrder = t.entityType === "order"
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${isOrder ? "bg-blue-50 border-blue-200 text-blue-700" : "bg-purple-50 border-purple-200 text-purple-700"}`}>
            {isOrder ? <ShoppingCart className="size-3" /> : <Package className="size-3" />}
            {t.entityType}
          </span>
        )
      },
    },
    {
      key: "order",
      label: "Reference",
      render: (t) => (
        <div className="min-w-0">
          {t.order?.orderNumber ? (
            <p className="text-sm font-mono font-medium">{t.order.orderNumber}</p>
          ) : t.product?.name ? (
            <p className="text-sm font-medium truncate max-w-[120px]">{t.product.name}</p>
          ) : (
            <p className="text-sm text-muted-foreground">#{t.entityId}</p>
          )}
          {t.trackingNumber && <p className="text-[10px] font-mono text-muted-foreground">{t.trackingNumber}</p>}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (t) => {
        const cfg = getStatusConfig(t.status)
        return (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${cfg.bg} ${cfg.color}`}>
            <span className={`size-1.5 rounded-full ${cfg.dot}`} />
            {t.status}
          </span>
        )
      },
    },
    {
      key: "performedBy",
      label: "By",
      render: (t) => (
        <div className="min-w-0">
          {t.performedBy?.name ? (
            <p className="text-xs font-medium truncate max-w-[100px]">{t.performedBy.name}</p>
          ) : t.performedByRole ? (
            <p className="text-xs text-muted-foreground capitalize">{t.performedByRole.replace(/_/g, " ")}</p>
          ) : (
            <span className="text-xs text-muted-foreground">-</span>
          )}
        </div>
      ),
    },
    {
      key: "created_at",
      label: "Time",
      render: (t) => (
        <div>
          <p className="text-xs font-medium">{getTimeSince(t.created_at)}</p>
          <p className="text-[10px] text-muted-foreground">{formatDate(t.created_at)}</p>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      {/* Gradient Header */}
      <div className="rounded-2xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 p-6 text-white shadow-lg shadow-blue-500/20">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Order Tracking</h1>
            <p className="mt-1 text-sm text-cyan-100">Real-time tracking events for all your orders and products</p>
          </div>
          <div className="hidden size-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm lg:flex">
            <Activity className="size-7" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Total Events</p>
            <p className="text-xl font-bold">{total.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Order Events</p>
            <p className="text-xl font-bold">{orderEvents}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Product Events</p>
            <p className="text-xl font-bold">{productEvents}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-cyan-200">Last 24h</p>
            <p className="text-xl font-bold">{recentEvents}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <input
            className={INPUT + " pl-9"}
            placeholder="Search by title, description, or tracking number..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <select
          className={INPUT + " sm:w-auto"}
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All Types</option>
          <option value="order">Orders</option>
          <option value="product">Products</option>
        </select>
        <select
          className={INPUT + " sm:w-auto"}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All Status</option>
          <option value="info">Info</option>
          <option value="success">Success</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
        </select>
        {(typeFilter || statusFilter || search) && (
          <button
            onClick={() => {
              setTypeFilter("")
              setStatusFilter("")
              setSearch("")
              setPage(1)
            }}
            className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200"
          >
            <X className="size-3" /> Clear filters
          </button>
        )}
      </div>

      {/* Events Table */}
      <DataTable
        columns={columns}
        data={events}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(r) => {
          const t = r as unknown as TrackingEvent
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setViewEvent(t)}
                title="View Details"
                className="text-gray-500 hover:text-blue-600 hover:bg-blue-50"
              >
                <Eye className="size-4" />
              </Button>
            </div>
          )
        }}
      />

      {/* View Event Modal */}
      <Modal
        open={!!viewEvent}
        onClose={() => setViewEvent(null)}
        title="Tracking Event Details"
        size="lg"
      >
        {viewEvent && (
          <div className="space-y-4">
            {/* Event Header */}
            {(() => {
              const cfg = getEventConfig(viewEvent.event)
              const Icon = cfg.icon
              const sCfg = getStatusConfig(viewEvent.status)
              return (
                <div className={`rounded-xl border p-4 ${cfg.bg}`}>
                  <div className="flex items-center gap-3">
                    <div className={`flex size-12 items-center justify-center rounded-xl bg-white/80 ${cfg.color}`}>
                      <Icon className="size-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-bold text-gray-900">{viewEvent.title || viewEvent.event.replace(/_/g, " ")}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${sCfg.bg} ${sCfg.color}`}>
                          <span className={`size-1.5 rounded-full ${sCfg.dot}`} />
                          {viewEvent.status}
                        </span>
                        <span className="text-[11px] text-gray-500 capitalize">{viewEvent.event.replace(/_/g, " ")}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}

            {/* Entity Info */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-2">Entity Type</p>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${viewEvent.entityType === "order" ? "bg-blue-50 border-blue-200 text-blue-700" : "bg-purple-50 border-purple-200 text-purple-700"}`}>
                  {viewEvent.entityType === "order" ? <ShoppingCart className="size-3" /> : <Package className="size-3" />}
                  {viewEvent.entityType}
                </span>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-2">Entity ID</p>
                <p className="text-sm font-mono font-bold">#{viewEvent.entityId}</p>
              </div>
            </div>

            {/* Reference */}
            {(viewEvent.order?.orderNumber || viewEvent.product?.name || viewEvent.trackingNumber) && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-2">Reference</p>
                <div className="space-y-1">
                  {viewEvent.order?.orderNumber && (
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="size-3.5 text-blue-500" />
                      <p className="text-sm font-semibold">{viewEvent.order.orderNumber}</p>
                    </div>
                  )}
                  {viewEvent.product?.name && (
                    <div className="flex items-center gap-2">
                      <Package className="size-3.5 text-purple-500" />
                      <p className="text-sm font-semibold">{viewEvent.product.name}</p>
                    </div>
                  )}
                  {viewEvent.trackingNumber && (
                    <div className="flex items-center gap-2">
                      <Hash className="size-3.5 text-gray-400" />
                      <p className="text-sm font-mono">{viewEvent.trackingNumber}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Description */}
            {viewEvent.description && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-1">Description</p>
                <p className="text-sm text-gray-700">{viewEvent.description}</p>
              </div>
            )}

            {/* Performed By */}
            {(viewEvent.performedBy?.name || viewEvent.performedByRole) && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-2">Performed By</p>
                <div className="flex items-center gap-2">
                  <div className="flex size-8 items-center justify-center rounded-lg bg-blue-100">
                    <User className="size-4 text-blue-600" />
                  </div>
                  <div>
                    {viewEvent.performedBy?.name && <p className="text-sm font-semibold">{viewEvent.performedBy.name}</p>}
                    {viewEvent.performedByRole && <p className="text-[10px] text-muted-foreground capitalize">{viewEvent.performedByRole.replace(/_/g, " ")}</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Location */}
            {formatLocation(viewEvent) && (
              <div className="rounded-xl bg-gray-50 p-3">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="size-3.5 text-gray-400" />
                  <p className="text-[10px] font-medium text-muted-foreground">Location</p>
                </div>
                <p className="text-sm">{formatLocation(viewEvent)}</p>
              </div>
            )}

            {/* Metadata */}
            {viewEvent.metadata && Object.keys(viewEvent.metadata).length > 0 && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-2">Additional Data</p>
                <div className="space-y-1">
                  {Object.entries(viewEvent.metadata).map(([key, val]) => (
                    <div key={key} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 border border-gray-100">
                      <span className="text-[11px] font-medium text-gray-500 capitalize">{key.replace(/_/g, " ")}</span>
                      <span className="text-[11px] font-semibold text-gray-700">{String(val)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Visibility */}
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <span className="text-xs text-gray-600">Public Visibility</span>
              <span className={`text-xs font-bold ${viewEvent.isPublic ? "text-emerald-600" : "text-gray-400"}`}>
                {viewEvent.isPublic ? "Visible to Customer" : "Internal Only"}
              </span>
            </div>

            {/* Timestamp */}
            <div className="rounded-xl bg-gray-50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="size-3.5 text-gray-400" />
                <p className="text-[10px] font-medium text-muted-foreground">Timestamp</p>
              </div>
              <p className="text-sm font-medium">{formatDate(viewEvent.created_at)}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{getTimeSince(viewEvent.created_at)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
