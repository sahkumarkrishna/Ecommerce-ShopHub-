import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, XCircle, CheckCircle2 } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ClientOrder {
  id: number
  orderNumber: string
  status: string
  total: number
  paymentStatus?: string
  customerName?: string
  source: string
  trackingNumber?: string
  created_at: string
  items?: Array<{ id: number; name: string; quantity: number; price: number; total: number }>
}

const statusOptions = ["pending", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"]

const FALLBACK: ClientOrder[] = [
  { id: 1, orderNumber: "ORD-4001", status: "delivered", total: 5299, paymentStatus: "paid", customerName: "Rahul Sharma", source: "web", created_at: "2026-07-23" },
  { id: 2, orderNumber: "ORD-4000", status: "shipped", total: 15749, paymentStatus: "paid", customerName: "Priya Patel", source: "pos", created_at: "2026-07-22" },
  { id: 3, orderNumber: "ORD-3999", status: "processing", total: 8924, paymentStatus: "partially_paid", customerName: "Amit Kumar", source: "phone", created_at: "2026-07-21" },
  { id: 4, orderNumber: "ORD-3998", status: "pending", total: 3149, paymentStatus: "unpaid", customerName: "Sneha Gupta", source: "web", created_at: "2026-07-20" },
]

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
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, search])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const updateStatus = async (orderId: number, newStatus: string) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: newStatus })
      toast(`Order updated to ${newStatus}`, "success")
      setViewOrder(null)
      fetchOrders()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update status", "error")
    }
  }

  const cancelOrder = async (orderId: number) => {
    if (!confirm("Cancel this order?")) return
    try {
      await api.put(`/orders/${orderId}/cancel`, { reason: "Cancelled by client" })
      toast("Order cancelled", "success")
      setViewOrder(null)
      fetchOrders()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to cancel", "error")
    }
  }

  const columns: Column<ClientOrder>[] = [
    { key: "orderNumber", label: "Order #", render: (o) => <span className="font-medium">{o.orderNumber}</span> },
    { key: "customerName", label: "Customer", render: (o) => o.customerName || "-" },
    { key: "total", label: "Amount", render: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
    { key: "paymentStatus", label: "Payment", render: (o) => o.paymentStatus ? <StatusBadge status={o.paymentStatus} /> : "-" },
    { key: "source", label: "Source", render: (o) => <span className="capitalize text-xs">{o.source}</span> },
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
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewOrder(r as unknown as ClientOrder)}><Eye className="size-4" /></Button>
            {(r as unknown as ClientOrder).status === "shipped" && (
              <Button variant="ghost" size="icon" onClick={() => updateStatus((r as unknown as ClientOrder).id, "delivered")}><CheckCircle2 className="size-4 text-emerald-500" /></Button>
            )}
          </div>
        )}
      />

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title="Order Details" size="lg">
        {viewOrder && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold">{viewOrder.orderNumber}</p>
                <p className="text-xs text-muted-foreground">{formatDate(viewOrder.created_at)} · {viewOrder.source}</p>
              </div>
              <StatusBadge status={viewOrder.status} />
            </div>
            {viewOrder.customerName && (
              <div className="rounded-xl border border-gray-100 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Customer</p>
                <p className="text-sm font-semibold">{viewOrder.customerName}</p>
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
            <div>
              <p className={LABEL}>Update Status</p>
              <div className="flex gap-2">
                <select id="status-select" className={INPUT + " flex-1"} defaultValue={viewOrder.status}>
                  {statusOptions.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                </select>
                <Button onClick={() => { const sel = document.getElementById("status-select") as HTMLSelectElement; if (sel && viewOrder) updateStatus(viewOrder.id, sel.value) }}>Update</Button>
              </div>
            </div>
            {viewOrder.status !== "cancelled" && viewOrder.status !== "delivered" && viewOrder.status !== "completed" && (
              <Button variant="destructive" className="w-full" onClick={() => viewOrder && cancelOrder(viewOrder.id)}>
                <XCircle className="size-4" /> Cancel Order
              </Button>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
