import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, CheckCircle2 } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface FSOOrder {
  id: number
  orderNumber: string
  status: string
  subtotal: number
  total: number
  paymentStatus?: string
  customerName?: string
  source: string
  created_at: string
  items?: Array<{ id: number; name: string; quantity: number; price: number; total: number }>
}

const statusOptions = ["pending", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"]

const FALLBACK: FSOOrder[] = [
  { id: 1, orderNumber: "ORD-4001", status: "delivered", subtotal: 4999, total: 5299, paymentStatus: "paid", customerName: "Rahul Sharma", source: "field", created_at: "2026-07-23" },
  { id: 2, orderNumber: "ORD-4000", status: "shipped", subtotal: 14999, total: 15749, paymentStatus: "paid", customerName: "Priya Patel", source: "field", created_at: "2026-07-22" },
  { id: 3, orderNumber: "ORD-3999", status: "processing", subtotal: 8499, total: 8924, paymentStatus: "partially_paid", customerName: "Amit Kumar", source: "field", created_at: "2026-07-21" },
  { id: 4, orderNumber: "ORD-3998", status: "pending", subtotal: 2999, total: 3149, paymentStatus: "unpaid", customerName: "Sneha Gupta", source: "field", created_at: "2026-07-20" },
]

export default function FSOOrdersPage() {
  const [orders, setOrders] = useState<FSOOrder[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [search, setSearch] = useState("")
  const [viewOrder, setViewOrder] = useState<FSOOrder | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      if (search) params.set("search", search)
      const res = await api.get<{ data: FSOOrder[]; total: number; totalPages: number }>(`/fso/orders/my-orders?${params.toString()}`)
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
      await api.put(`/fso/orders/${orderId}/status`, { status: newStatus })
      toast(`Order updated to ${newStatus}`, "success")
      fetchOrders()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update status", "error")
    }
  }

  const columns: Column<FSOOrder>[] = [
    { key: "orderNumber", label: "Order #", render: (o) => <span className="font-medium">{o.orderNumber}</span> },
    { key: "customerName", label: "Customer", render: (o) => o.customerName || "-" },
    { key: "total", label: "Amount", render: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
    { key: "paymentStatus", label: "Payment", render: (o) => o.paymentStatus ? <StatusBadge status={o.paymentStatus} /> : "-" },
    { key: "created_at", label: "Date", render: (o) => formatDate(o.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Orders</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} orders total</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Create Order
        </Button>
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
            <Button variant="ghost" size="icon" onClick={() => setViewOrder(r as unknown as FSOOrder)}><Eye className="size-4" /></Button>
            {(r as unknown as FSOOrder).status === "shipped" && (
              <Button variant="ghost" size="icon" onClick={() => updateStatus((r as unknown as FSOOrder).id, "delivered")}><CheckCircle2 className="size-4 text-emerald-500" /></Button>
            )}
          </div>
        )}
      />

      {/* View modal */}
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
            {viewOrder.items && viewOrder.items.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">Items</p>
                {viewOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-gray-100 p-2.5 mb-1">
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-[10px] text-muted-foreground">Qty: {item.quantity} × {formatCurrency(item.price)}</p>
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
                <select className={INPUT + " flex-1"} defaultValue={viewOrder.status}>
                  {statusOptions.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                </select>
                <Button onClick={() => { const sel = document.querySelector<HTMLSelectElement>("select"); if (sel && viewOrder) updateStatus(viewOrder.id, sel.value) }}>Update</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create order modal - simplified */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Order">
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Use the cart system or contact support to create new field orders.</p>
          <Button className="w-full" onClick={() => setShowCreate(false)}>Got it</Button>
        </div>
      </Modal>
    </div>
  )
}
