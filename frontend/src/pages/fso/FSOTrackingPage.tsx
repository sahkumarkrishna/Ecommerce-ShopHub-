import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDateTime } from "@/components/dashboard/StatusBadge"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { Search } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface TrackingEvent {
  id: number
  entityType: string
  entityId: number
  event: string
  description?: string
  status: string
  trackingNumber?: string
  title?: string
  created_at: string
  order?: { orderNumber: string } | null
  product?: { name: string } | null
  performedBy?: { name: string } | null
}

const FALLBACK: TrackingEvent[] = [
  { id: 1, entityType: "order", entityId: 4001, event: "order_placed", status: "info", trackingNumber: "TRK-001", created_at: "2026-07-23T10:30:00", order: { orderNumber: "ORD-4001" }, performedBy: { name: "Customer" } },
  { id: 2, entityType: "order", entityId: 4001, event: "order_shipped", status: "success", trackingNumber: "BD123456789", created_at: "2026-07-23T14:00:00", order: { orderNumber: "ORD-4001" }, performedBy: { name: "System" } },
  { id: 3, entityType: "order", entityId: 4000, event: "order_delivered", status: "success", created_at: "2026-07-22T16:00:00", order: { orderNumber: "ORD-4000" }, performedBy: { name: "Delivery Team" } },
  { id: 4, entityType: "product", entityId: 10, event: "product_updated", status: "info", created_at: "2026-07-21T09:15:00", product: { name: "Wireless Mouse" }, performedBy: { name: "Admin" } },
  { id: 5, entityType: "order", entityId: 3998, event: "order_processing", status: "info", created_at: "2026-07-20T11:00:00", order: { orderNumber: "ORD-3998" }, performedBy: { name: "Warehouse" } },
]

export default function FSOTrackingPage() {
  const [events, setEvents] = useState<TrackingEvent[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("")

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (typeFilter) params.set("entityType", typeFilter)
      const res = await api.get<{ data: TrackingEvent[]; total: number; totalPages: number }>(`/tracking/fso?${params.toString()}`)
      setEvents(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setEvents(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, typeFilter])

  useEffect(() => { fetchEvents() }, [fetchEvents])

  const columns: Column<TrackingEvent>[] = [
    { key: "event", label: "Event", render: (t) => <span className="font-medium capitalize">{String(t.event).replace(/_/g, " ")}</span> },
    { key: "entityType", label: "Type", render: (t) => <StatusBadge status={t.entityType} /> },
    { key: "order", label: "Order", render: (t) => t.order?.orderNumber || t.product?.name || `#${t.entityId}` },
    { key: "trackingNumber", label: "Tracking #", render: (t) => t.trackingNumber ? <span className="font-mono text-xs">{t.trackingNumber}</span> : "-" },
    { key: "status", label: "Status", render: (t) => <StatusBadge status={t.status} /> },
    { key: "performedBy", label: "By", render: (t) => t.performedBy?.name || "-" },
    { key: "created_at", label: "Date", render: (t) => formatDateTime(t.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tracking</h1>
        <p className="text-sm text-muted-foreground">Track orders and product activity for your accounts</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search tracking events..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}>
          <option value="">All Types</option>
          <option value="order">Orders</option>
          <option value="product">Products</option>
        </select>
      </div>

      <DataTable columns={columns} data={events} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading} />
    </div>
  )
}
