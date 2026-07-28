import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { api } from "@/lib/api"
import { Eye } from "lucide-react"
import { Button } from "@/components/ui/button"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ClientOrder {
  id: number
  orderNumber: string
  status: string
  total: number
  customer?: { id: number; name: string; phone?: string; email?: string; companyName?: string } | null
  trackingNumber?: string
  created_at: string
  items?: Array<{ id: number; name: string; quantity: number; price: number; total: number }>
}

const statusOptions = ["pending", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"]

const FALLBACK: ClientOrder[] = []

export default function ClientOrdersPage() {
  const [orders, setOrders] = useState<ClientOrder[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [search, setSearch] = useState("")
  const [viewOrder, setViewOrder] = useState<ClientOrder | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      if (search) params.set("search", search)
      const res = await api.get<{ data: ClientOrder[]; total: number; totalPages: number }>(`/orders?${params.toString()}`)
      setOrders(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setOrders(FALLBACK)
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, search])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const columns: Column<ClientOrder>[] = [
    { key: "orderNumber", label: "Order #", render: (o) => <span className="font-medium">{o.orderNumber}</span> },
    {
      key: "customer", label: "Customer", render: (o) => {
        if (!o.customer) return <span className="text-xs text-muted-foreground">-</span>
        return (
          <div>
            <p className="text-xs font-medium">ID: {o.customer.id}</p>
            <p className="text-xs text-muted-foreground">{o.customer.email || "-"}</p>
          </div>
        )
      }
    },
    { key: "total", label: "Amount", render: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
    { key: "created_at", label: "Date", render: (o) => formatDate(o.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Orders</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} orders total</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input className={INPUT + " pl-9"} placeholder="Search orders..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          {statusOptions.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </div>

      <DataTable columns={columns} data={orders} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <Button variant="ghost" size="icon" onClick={() => setViewOrder(r as unknown as ClientOrder)}><Eye className="size-4" /></Button>
        )}
      />

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title="Order Details" size="lg">
        {viewOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold">{viewOrder.orderNumber}</p>
                <p className="text-xs text-muted-foreground">{formatDate(viewOrder.created_at)}</p>
              </div>
              <StatusBadge status={viewOrder.status} />
            </div>
            {viewOrder.customer && (
              <div className="rounded-xl border border-gray-100 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Customer</p>
                <p className="text-sm font-semibold">{viewOrder.customer.name}</p>
                <p className="text-xs text-muted-foreground">ID: {viewOrder.customer.id} · {viewOrder.customer.email || "-"}</p>
              </div>
            )}
            {viewOrder.trackingNumber && (
              <div className="rounded-xl border border-gray-100 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Tracking Number</p>
                <p className="text-sm font-mono">{viewOrder.trackingNumber}</p>
              </div>
            )}
            {viewOrder.items && viewOrder.items.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">Items</p>
                {viewOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-2.5 mb-1">
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-[10px] text-muted-foreground">Qty: {item.quantity} x {formatCurrency(item.price)}</p>
                    </div>
                    <p className="text-sm font-semibold">{formatCurrency(item.total)}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <p className="text-sm font-medium">Total</p>
              <p className="text-lg font-bold text-primary">{formatCurrency(viewOrder.total)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}


