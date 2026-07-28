import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  Eye, Package, Search, RefreshCw, ShoppingBag, XCircle, MapPin, Hash,
} from "lucide-react"

const INPUT =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface OrderData {
  id: number
  orderNumber: string
  customer_id: number
  customer?: { name: string; phone?: string; email?: string } | null
  client?: { id?: number; name: string; email?: string } | null
  status: string
  total: number
  subtotal?: number
  discount?: number
  taxAmount?: number
  shippingCost?: number
  paymentStatus?: string
  paymentMethod?: string
  shippingAddress?: string | Record<string, unknown>
  notes?: string
  created_at: string
  deliveredAt?: string
  shippedAt?: string
  expectedDeliveryDate?: string
}

const STATUSES = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"]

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

const PAYMENT_STATUS_CONFIG: Record<string, { color: string; bg: string }> = {
  paid: { color: "text-emerald-700", bg: "bg-emerald-100" },
  pending: { color: "text-amber-700", bg: "bg-amber-100" },
  partial: { color: "text-blue-700", bg: "bg-blue-100" },
  refunded: { color: "text-gray-600", bg: "bg-gray-100" },
  failed: { color: "text-red-700", bg: "bg-red-100" },
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}>
      <span className={`size-1.5 rounded-full ${cfg.dot}`} />
      {status.replace(/_/g, " ")}
    </span>
  )
}

function PaymentBadge({ status }: { status?: string }) {
  const ps = status || "pending"
  const cfg = PAYMENT_STATUS_CONFIG[ps] || PAYMENT_STATUS_CONFIG.pending
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}>
      {ps}
    </span>
  )
}

export default function FSOOrdersPage() {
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
      const res = await api.get<{ data: OrderData[]; total: number; totalPages: number }>(`/fso/orders?${params.toString()}`)
      setOrders(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setOrders([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleStatusUpdate = async () => {
    if (!updateOrder || !updateStatus) return
    try {
      await api.put(`/fso/orders/${updateOrder.id}/status`, { status: updateStatus })
      toast(`Order updated to ${updateStatus.replace(/_/g, " ")}`, "success")
      setUpdateOrder(null)
      fetchOrders()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const paidRevenue = orders.filter(o => o.paymentStatus === "paid").reduce((s, o) => s + Number(o.total || 0), 0)
  const pendingOrders = orders.filter(o => o.status === "pending").length
  const deliveredOrders = orders.filter(o => ["delivered", "completed"].includes(o.status)).length

  const columns: Column<OrderData>[] = [
    {
      key: "orderNumber",
      label: "Order",
      render: (o) => (
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-100">
            <Hash className="size-3.5 text-blue-600" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold font-mono">{o.orderNumber}</p>
            <p className="text-[10px] text-muted-foreground">#{o.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (o) => (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-blue-100 text-[9px] font-bold text-blue-700">
              #{o.customer_id}
            </span>
            <p className="text-sm font-medium truncate max-w-[120px]">{o.customer?.name || "Unknown"}</p>
          </div>
          {o.customer?.email && <p className="text-[11px] text-muted-foreground truncate max-w-[140px] ml-6.5">{o.customer.email}</p>}
        </div>
      ),
    },
    {
      key: "client",
      label: "Client (Owner)",
      render: (o) => (
        <div className="min-w-0">
          {o.client?.name ? (
            <>
              <div className="flex items-center gap-1.5">
                {o.client.id && (
                  <span className="inline-flex size-5 shrink-0 items-center justify-center rounded bg-amber-100 text-[9px] font-bold text-amber-700">
                    #{o.client.id}
                  </span>
                )}
                <p className="text-sm font-medium truncate max-w-[120px]">{o.client.name}</p>
              </div>
              {o.client.email && <p className="text-[11px] text-muted-foreground truncate max-w-[140px] ml-6.5">{o.client.email}</p>}
            </>
          ) : (
            <span className="text-xs text-gray-400">—</span>
          )}
        </div>
      ),
    },
    {
      key: "total",
      label: "Amount",
      render: (o) => (
        <div className="text-right">
          <p className="text-sm font-bold">{formatCurrency(o.total)}</p>
          {o.discount ? <p className="text-[10px] text-muted-foreground">-{formatCurrency(o.discount)}</p> : null}
        </div>
      ),
    },
    {
      key: "paymentStatus",
      label: "Payment",
      render: (o) => (
        <div>
          <PaymentBadge status={o.paymentStatus} />
          {o.paymentMethod && <p className="text-[10px] text-muted-foreground mt-0.5 capitalize">{o.paymentMethod.replace(/_/g, " ")}</p>}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (o) => <StatusBadge status={o.status} />,
    },
    {
      key: "created_at",
      label: "Date",
      render: (o) => (
        <div>
          <p className="text-xs font-medium">{formatDate(o.created_at)}</p>
          {o.deliveredAt && <p className="text-[10px] text-emerald-600">Delivered {formatDate(o.deliveredAt)}</p>}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      {/* Gradient Header */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-blue-500/20">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Orders</h1>
            <p className="mt-1 text-sm text-blue-100">Manage and track your assigned orders</p>
          </div>
          <div className="hidden size-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm lg:flex">
            <ShoppingBag className="size-7" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-blue-200">Total Orders</p>
            <p className="text-xl font-bold">{total}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-blue-200">Revenue (Paid)</p>
            <p className="text-xl font-bold">{formatCurrency(paidRevenue)}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-blue-200">Pending</p>
            <p className="text-xl font-bold">{pendingOrders}</p>
          </div>
          <div className="rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
            <p className="text-[10px] font-medium text-blue-200">Delivered</p>
            <p className="text-xl font-bold">{deliveredOrders}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <input
            className={INPUT + " pl-9"}
            placeholder="Search orders..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <select
          className={INPUT + " sm:w-auto"}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
        >
          <option value="">All Status</option>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, " ").charAt(0).toUpperCase() + s.replace(/_/g, " ").slice(1)}</option>)}
        </select>
        {statusFilter && (
          <button onClick={() => setStatusFilter("")} className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-200">
            {statusFilter.replace(/_/g, " ")} <XCircle className="size-3" />
          </button>
        )}
      </div>

      {/* Orders Table */}
      <DataTable
        columns={columns}
        data={orders}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        loading={loading}
        actions={(r) => {
          const o = r as unknown as OrderData
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button variant="ghost" size="icon" onClick={() => setViewOrder(o)} title="View Details" className="text-gray-500 hover:text-blue-600 hover:bg-blue-50">
                <Eye className="size-4" />
              </Button>
              {o.status !== "delivered" && o.status !== "cancelled" && o.status !== "completed" && (
                <Button variant="ghost" size="icon" onClick={() => { setUpdateOrder(o); setUpdateStatus(o.status) }} title="Update Status" className="text-gray-500 hover:text-amber-600 hover:bg-amber-50">
                  <RefreshCw className="size-4" />
                </Button>
              )}
            </div>
          )
        }}
      />

      {/* View Order Modal */}
      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title={`Order ${viewOrder?.orderNumber || ""}`} size="lg">
        {viewOrder && (
          <div className="space-y-4">
            {/* Header */}
            <div className="rounded-xl bg-gradient-to-r from-blue-500/10 to-indigo-500/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-12 items-center justify-center rounded-xl bg-blue-100">
                    <Package className="size-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-lg font-bold font-mono">{viewOrder.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">Order #{viewOrder.id}</p>
                  </div>
                </div>
                <StatusBadge status={viewOrder.status} />
              </div>
            </div>

            {/* Customer & Client */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-blue-50/50 p-3">
                <p className="text-[10px] font-medium text-blue-600 mb-2">Customer</p>
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-6 items-center justify-center rounded-md bg-blue-100 text-[10px] font-bold text-blue-700">
                    #{viewOrder.customer_id}
                  </span>
                  <p className="text-sm font-semibold">{viewOrder.customer?.name || "Unknown"}</p>
                </div>
                {viewOrder.customer?.email && <p className="text-xs text-gray-500 mt-1">{viewOrder.customer.email}</p>}
                {viewOrder.customer?.phone && <p className="text-xs text-gray-500">{viewOrder.customer.phone}</p>}
              </div>
              <div className="rounded-xl bg-amber-50/50 p-3">
                <p className="text-[10px] font-medium text-amber-600 mb-2">Client (Owner)</p>
                {viewOrder.client?.name ? (
                  <>
                    <div className="flex items-center gap-2">
                      {viewOrder.client.id && (
                        <span className="inline-flex size-6 items-center justify-center rounded-md bg-amber-100 text-[10px] font-bold text-amber-700">
                          #{viewOrder.client.id}
                        </span>
                      )}
                      <p className="text-sm font-semibold">{viewOrder.client.name}</p>
                    </div>
                    {viewOrder.client.email && <p className="text-xs text-gray-500 mt-1">{viewOrder.client.email}</p>}
                  </>
                ) : (
                  <p className="text-sm text-gray-400">No client assigned</p>
                )}
              </div>
            </div>

            {/* Amount */}
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-[10px] font-medium text-muted-foreground mb-2">Order Total</p>
              <p className="text-2xl font-bold">{formatCurrency(viewOrder.total)}</p>
              {viewOrder.subtotal && (
                <div className="mt-1 space-y-0.5 text-xs text-gray-500">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(viewOrder.subtotal)}</span></div>
                  {viewOrder.discount ? <div className="flex justify-between"><span>Discount</span><span>-{formatCurrency(viewOrder.discount)}</span></div> : null}
                  {viewOrder.taxAmount ? <div className="flex justify-between"><span>Tax</span><span>{formatCurrency(viewOrder.taxAmount)}</span></div> : null}
                  {viewOrder.shippingCost ? <div className="flex justify-between"><span>Shipping</span><span>{formatCurrency(viewOrder.shippingCost)}</span></div> : null}
                </div>
              )}
            </div>

            {/* Status Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-[10px] text-muted-foreground mb-1">Order Status</p>
                <StatusBadge status={viewOrder.status} />
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-[10px] text-muted-foreground mb-1">Payment</p>
                <PaymentBadge status={viewOrder.paymentStatus} />
                {viewOrder.paymentMethod && <p className="text-[10px] text-muted-foreground mt-1 capitalize">{viewOrder.paymentMethod.replace(/_/g, " ")}</p>}
              </div>
            </div>

            {/* Shipping Address */}
            {viewOrder.shippingAddress && (
              <div className="rounded-xl bg-gray-50 p-3">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="size-3.5 text-gray-400" />
                  <p className="text-[10px] font-medium text-muted-foreground">Shipping Address</p>
                </div>
                <p className="text-sm">
                  {typeof viewOrder.shippingAddress === "string"
                    ? viewOrder.shippingAddress
                    : JSON.stringify(viewOrder.shippingAddress)}
                </p>
              </div>
            )}

            {/* Notes */}
            {viewOrder.notes && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-1">Notes</p>
                <p className="text-sm">{viewOrder.notes}</p>
              </div>
            )}

            {/* Timeline */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Timeline</p>
              <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <span className="text-xs text-gray-600">Created</span>
                <span className="text-xs font-medium">{formatDate(viewOrder.created_at)}</span>
              </div>
              {viewOrder.shippedAt && (
                <div className="flex items-center justify-between rounded-xl bg-cyan-50 p-3">
                  <span className="text-xs text-cyan-600">Shipped</span>
                  <span className="text-xs font-medium text-cyan-700">{formatDate(viewOrder.shippedAt)}</span>
                </div>
              )}
              {viewOrder.deliveredAt && (
                <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-3">
                  <span className="text-xs text-emerald-600">Delivered</span>
                  <span className="text-xs font-medium text-emerald-700">{formatDate(viewOrder.deliveredAt)}</span>
                </div>
              )}
            </div>

            {/* Update Status */}
            {viewOrder.status !== "delivered" && viewOrder.status !== "cancelled" && viewOrder.status !== "completed" && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                <p className="text-sm font-semibold text-blue-800 mb-3">Update Order Status</p>
                <Button
                  variant="outline"
                  className="w-full gap-1 border-blue-300 text-blue-600 hover:bg-blue-50"
                  onClick={() => { setViewOrder(null); setUpdateOrder(viewOrder); setUpdateStatus(viewOrder.status) }}
                >
                  <RefreshCw className="size-4" /> Change Status
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Update Status Modal */}
      <Modal open={!!updateOrder} onClose={() => setUpdateOrder(null)} title="Update Order Status" size="sm">
        {updateOrder && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-[10px] font-medium text-muted-foreground">Order</p>
              <p className="text-sm font-mono font-bold">{updateOrder.orderNumber}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground">Current:</span>
                <StatusBadge status={updateOrder.status} />
              </div>
            </div>
            <div className="space-y-1.5">
              {STATUSES.map((s) => {
                const cfg = STATUS_CONFIG[s]
                return (
                  <button
                    key={s}
                    onClick={() => setUpdateStatus(s)}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left text-sm transition-all ${
                      updateStatus === s ? "border-blue-400 bg-blue-50 ring-1 ring-blue-200" : "border-gray-100 hover:border-gray-200"
                    }`}
                  >
                    <span className={`size-2 rounded-full ${cfg.dot}`} />
                    <span className="font-medium capitalize">{s.replace(/_/g, " ")}</span>
                    {updateStatus === s && <span className="ml-auto text-xs font-medium text-blue-600">Selected</span>}
                  </button>
                )
              })}
            </div>
            <Button
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
              onClick={handleStatusUpdate}
              disabled={updateStatus === updateOrder.status}
            >
              Update Status
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
