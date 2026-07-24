import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Search, Eye, Package, Truck, MapPin, CreditCard } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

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
  status: string
  paymentStatus: string
  created_at: string
  shippingAddress?: any
  notes?: string
  items?: OrderItem[]
  client?: { name: string; email?: string } | null
  fieldSalesOfficer?: { name: string } | null
}

const FALLBACK: OrderData[] = [
  { id: 4001, orderNumber: "ORD-4001", total: 4999, status: "delivered", paymentStatus: "paid", created_at: "2026-07-20", items: [{ name: "Wireless Earbuds Pro", quantity: 1, price: 4999 }], client: { name: "Rajesh Kumar" } },
  { id: 4002, orderNumber: "ORD-4002", total: 14999, status: "shipped", paymentStatus: "paid", created_at: "2026-07-18", items: [{ name: "Smart Watch X1", quantity: 1, price: 14999 }], client: { name: "Priya Singh" } },
  { id: 4003, orderNumber: "ORD-4003", total: 1999, status: "processing", paymentStatus: "paid", created_at: "2026-07-16", items: [{ name: "USB-C Hub Adapter", quantity: 2, price: 999 }], client: { name: "Amit Patel" } },
  { id: 4004, orderNumber: "ORD-4004", total: 8499, status: "pending", paymentStatus: "unpaid", created_at: "2026-07-14", items: [{ name: "Laptop Stand", quantity: 1, price: 3299 }, { name: "Wireless Mouse", quantity: 1, price: 1799 }], client: { name: "Neha Sharma" } },
  { id: 4005, orderNumber: "ORD-4005", total: 2499, status: "cancelled", paymentStatus: "refunded", created_at: "2026-07-10", items: [{ name: "Bluetooth Speaker Mini", quantity: 1, price: 2499 }], client: { name: "Vikram Mehta" } },
]

const ORDER_STEPS = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"]

function OrderTimeline({ status }: { status: string }) {
  const currentIdx = ORDER_STEPS.indexOf(status)
  return (
    <div className="flex items-center gap-0 overflow-x-auto py-2">
      {ORDER_STEPS.map((step, i) => {
        const isActive = i <= currentIdx && currentIdx >= 0
        return (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center">
              <div className={`size-3 rounded-full sm:size-4 ${isActive ? "bg-primary" : "bg-gray-200"}`} />
              <p className={`mt-1 text-[8px] font-medium capitalize sm:text-[10px] ${isActive ? "text-primary" : "text-gray-400"}`}>
                {step.replace(/_/g, " ")}
              </p>
            </div>
            {i < ORDER_STEPS.length - 1 && (
              <div className={`mx-0.5 h-0.5 w-4 sm:mx-1 sm:w-8 ${i < currentIdx ? "bg-primary" : "bg-gray-200"}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OrderData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewOrder, setViewOrder] = useState<OrderData | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: OrderData[]; total: number; totalPages: number }>(`/customer/orders?${params.toString()}`)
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

  const openOrderDetail = async (order: OrderData) => {
    setViewOrder(order)
    setDetailLoading(true)
    try {
      const res = await api.get<{ data: OrderData }>(`/customer/orders/${order.id}`)
      setViewOrder(res.data as any)
    } catch {
      // use list data
    } finally {
      setDetailLoading(false)
    }
  }

  const handleCancel = async (id: number) => {
    try {
      await api.put(`/customer/orders/${id}/cancel`, { reason: "Customer requested cancellation" })
      toast("Order cancelled", "success")
      fetchOrders()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to cancel order"
      toast(msg, "error")
    }
  }

  const columns: Column<OrderData>[] = [
    { key: "orderNumber", label: "Order #", render: (o) => <span className="font-medium">{o.orderNumber}</span> },
    { key: "total", label: "Total", render: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { key: "status", label: "Status", render: (o) => <StatusBadge status={o.status} /> },
    { key: "paymentStatus", label: "Payment", render: (o) => <StatusBadge status={o.paymentStatus} /> },
    { key: "created_at", label: "Date", render: (o) => formatDate(o.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Orders</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Track and manage your orders</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search by order number..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " flex-1 sm:flex-none sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="out_for_delivery">Out for Delivery</option>
          <option value="delivered">Delivered</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <DataTable columns={columns} data={orders} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(o) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => openOrderDetail(o as unknown as OrderData)}><Eye className="size-4" /></Button>
          </div>
        )}
      />

      <Modal open={!!viewOrder} onClose={() => setViewOrder(null)} title="Order Details" size="lg">
        {viewOrder && (
          <div className="space-y-4">
            {detailLoading ? (
              <div className="flex justify-center py-8">
                <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-lg font-bold">{viewOrder.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">Placed on {formatDateTime(viewOrder.created_at)}</p>
                  </div>
                  <StatusBadge status={viewOrder.status} />
                </div>

                {["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"].includes(viewOrder.status) && (
                  <OrderTimeline status={viewOrder.status} />
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-100 p-3 space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CreditCard className="size-3" /> Payment</p>
                    <p className="text-sm font-semibold capitalize">{viewOrder.paymentStatus?.replace(/_/g, " ")}</p>
                    <p className="text-sm font-bold text-primary">{formatCurrency(viewOrder.total)}</p>
                  </div>
                  <div className="rounded-xl border border-gray-100 p-3 space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Truck className="size-3" /> Seller</p>
                    <p className="text-sm font-medium">{viewOrder.client?.name || "-"}</p>
                    {viewOrder.fieldSalesOfficer && <p className="text-xs text-muted-foreground">FSO: {viewOrder.fieldSalesOfficer.name}</p>}
                  </div>
                </div>

                {viewOrder.shippingAddress && (
                  <div className="rounded-xl border border-gray-100 p-3 space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><MapPin className="size-3" /> Shipping Address</p>
                    <p className="text-sm text-gray-700">
                      {typeof viewOrder.shippingAddress === "string"
                        ? viewOrder.shippingAddress
                        : [viewOrder.shippingAddress.addressLine1, viewOrder.shippingAddress.city, viewOrder.shippingAddress.state, viewOrder.shippingAddress.postalCode].filter(Boolean).join(", ")}
                    </p>
                  </div>
                )}

                {viewOrder.items && viewOrder.items.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium">Items ({viewOrder.items.length})</p>
                    <div className="space-y-2">
                      {viewOrder.items.map((item, i) => (
                        <div key={i} className="flex items-center gap-3 rounded-lg border border-gray-100 p-2.5 sm:p-3">
                          <div className="flex size-10 items-center justify-center rounded-lg bg-gray-100 shrink-0">
                            <Package className="size-5 text-gray-400" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{item.name}</p>
                            <p className="text-xs text-muted-foreground">Qty: {item.quantity} {item.sku && `· ${item.sku}`}</p>
                          </div>
                          <p className="text-sm font-semibold shrink-0">{formatCurrency(item.price * item.quantity)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {viewOrder.notes && (
                  <div className="rounded-xl bg-gray-50 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Notes</p>
                    <p className="text-sm text-gray-700">{viewOrder.notes}</p>
                  </div>
                )}

                {(viewOrder.status === "pending" || viewOrder.status === "confirmed") && (
                  <div className="flex gap-2">
                    <Button variant="destructive" className="flex-1" onClick={() => { handleCancel(viewOrder.id); setViewOrder(null) }}>
                      Cancel Order
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
