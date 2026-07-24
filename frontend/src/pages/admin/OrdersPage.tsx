import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, CreditCard, Truck, RefreshCw } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface OrderData {
  id: number
  order_number: string
  customer_name: string
  customer_email?: string
  status: string
  total_amount: number
  paid_amount?: number
  payment_status?: string
  items?: number
  payment_method?: string
  shipping_address?: string
  notes?: string
  created_at: string
  updated_at?: string
}

const FALLBACK: OrderData[] = [
  { id: 1, order_number: "ORD-1001", customer_name: "Priya Sharma", status: "delivered", total_amount: 12500, paid_amount: 12500, payment_status: "paid", items: 3, payment_method: "UPI", created_at: "2026-07-20" },
  { id: 2, order_number: "ORD-1002", customer_name: "Rahul Patel", status: "shipped", total_amount: 8750, paid_amount: 8750, payment_status: "paid", items: 2, payment_method: "Card", created_at: "2026-07-22" },
  { id: 3, order_number: "ORD-1003", customer_name: "Anjali Desai", status: "processing", total_amount: 4200, payment_status: "pending", items: 1, payment_method: "COD", created_at: "2026-07-23" },
  { id: 4, order_number: "ORD-1004", customer_name: "Vikram Singh", status: "pending", total_amount: 21000, payment_status: "pending", items: 5, payment_method: "NetBanking", created_at: "2026-07-23" },
  { id: 5, order_number: "ORD-1005", customer_name: "Meena Iyer", status: "cancelled", total_amount: 3400, paid_amount: 0, payment_status: "refunded", items: 1, payment_method: "Card", created_at: "2026-07-18" },
]

const STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"]
const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-700",
  processing: "bg-blue-100 text-blue-700",
  shipped: "bg-indigo-100 text-indigo-700",
  delivered: "bg-emerald-100 text-emerald-700",
  cancelled: "bg-red-100 text-red-700",
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewOrder, setViewOrder] = useState<OrderData | null>(null)
  const [updateOrder, setUpdateOrder] = useState<OrderData | null>(null)
  const [updateStatus, setUpdateStatus] = useState("")

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.getAdminOrders(params.toString()) as { data: OrderData[]; total: number; totalPages: number }
      setOrders(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setOrders(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleStatusUpdate = async () => {
    if (!updateOrder || !updateStatus) return
    try {
      await api.put(`/admin/orders/${updateOrder.id}/status`, { status: updateStatus })
      toast(`Order updated to ${updateStatus}`, "success")
      setUpdateOrder(null)
      fetchOrders()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const totalRevenue = orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total_amount, 0)
  const pendingOrders = orders.filter(o => o.status === "pending").length
  const shippedOrders = orders.filter(o => o.status === "shipped").length

  const columns: Column<OrderData>[] = [
    { key: "order_number", label: "Order", render: (o) => <span className="font-mono text-sm font-medium">{o.order_number}</span> },
    { key: "customer_name", label: "Customer", render: (o) => <span className="font-medium">{o.customer_name}</span> },
    { key: "items", label: "Items", render: (o) => String(o.items || 0) },
    { key: "total_amount", label: "Total", render: (o) => formatCurrency(o.total_amount) },
    { key: "payment_status", label: "Payment", render: (o) => o.payment_status ? <StatusBadge status={o.payment_status} /> : "-" },
    { key: "status", label: "Status", render: (o) => (
      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[o.status] || "bg-gray-100 text-gray-700"}`}>{o.status}</span>
    )},
    { key: "created_at", label: "Date", render: (o) => formatDate(o.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Orders</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">{total} orders</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard title="Revenue" value={formatCurrency(totalRevenue)} icon={CreditCard} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Pending" value={String(pendingOrders)} icon={RefreshCw} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Shipped" value={String(shippedOrders)} icon={Truck} iconBg="bg-blue-100 text-blue-600" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input className={INPUT + " sm:max-w-xs"} placeholder="Search orders..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
        </select>
      </div>

      <DataTable columns={columns} data={orders} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const o = r as unknown as OrderData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewOrder(o)} title="View"><Eye className="size-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => { setUpdateOrder(o); setUpdateStatus(o.status) }} title="Update Status"><RefreshCw className="size-4" /></Button>
            </div>
          )
        }}
      />

      {/* View Order Modal */}
      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title={`Order ${viewOrder?.order_number || ""}`} size="lg">
        {viewOrder && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold">{viewOrder.order_number}</p>
              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[viewOrder.status] || ""}`}>{viewOrder.status}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3"><p className="text-[10px] font-medium text-muted-foreground">Customer</p><p className="text-sm font-medium">{viewOrder.customer_name}</p>{viewOrder.customer_email && <p className="text-xs text-gray-500">{viewOrder.customer_email}</p>}</div>
              <div className="rounded-xl bg-gray-50 p-3 text-right"><p className="text-[10px] font-medium text-muted-foreground">Total</p><p className="text-lg font-bold">{formatCurrency(viewOrder.total_amount)}</p></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-xl font-bold">{viewOrder.items || 0}</p><p className="text-[10px] text-muted-foreground">Items</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-sm font-bold">{viewOrder.payment_method || "N/A"}</p><p className="text-[10px] text-muted-foreground">Method</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-sm font-bold capitalize">{viewOrder.payment_status || "N/A"}</p><p className="text-[10px] text-muted-foreground">Payment</p></div>
            </div>
            {viewOrder.shipping_address && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Shipping Address</p>
                <p className="text-sm">{viewOrder.shipping_address}</p>
              </div>
            )}
            {viewOrder.notes && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Notes</p>
                <p className="text-sm">{viewOrder.notes}</p>
              </div>
            )}
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <span className="text-sm text-gray-600">Created</span>
              <span className="text-sm font-medium">{formatDate(viewOrder.created_at)}</span>
            </div>
            <Button className="w-full" variant="outline" onClick={() => { setViewOrder(null); setUpdateOrder(viewOrder); setUpdateStatus(viewOrder.status) }}>
              Update Status
            </Button>
          </div>
        )}
      </Modal>

      {/* Update Status Modal */}
      <Modal open={!!updateOrder} onClose={() => setUpdateOrder(null)} title="Update Order Status" size="sm">
        {updateOrder && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Updating <span className="font-medium">{updateOrder.order_number}</span> from{" "}
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[updateOrder.status] || ""}`}>{updateOrder.status}</span>
            </p>
            <div className="space-y-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setUpdateStatus(s)}
                  className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left text-sm transition-all ${
                    updateStatus === s ? "border-primary bg-primary/5" : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[s]}`}>{s}</span>
                  {updateStatus === s && <span className="ml-auto text-xs text-primary">Selected</span>}
                </button>
              ))}
            </div>
            <Button className="w-full" onClick={handleStatusUpdate}>Update Status</Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
