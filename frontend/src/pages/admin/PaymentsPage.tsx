import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, CreditCard, DollarSign, RefreshCw, CheckCircle, Clock, Ban, Package, Search } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface OrderItem {
  product_id: number
  product_name: string
  quantity: number
  price: number
}

interface PaymentData {
  id: number
  order_id: number
  user_id: number
  owner_id?: number
  amount: number
  method: string
  status: string
  metadata?: Record<string, unknown> | null
  created_at: string
  order?: { orderNumber: string; total: number; paymentStatus?: string } | null
  user?: { name: string; email: string } | null
  customer?: { name: string; phone: string; email?: string } | null
  owner?: { name: string; email: string; company?: string } | null
  orderItems?: OrderItem[]
}

const STATUS_CONFIG: Record<string, { icon: typeof CreditCard; color: string; bg: string }> = {
  completed: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-100" },
  pending: { icon: Clock, color: "text-amber-600", bg: "bg-amber-100" },
  refunded: { icon: RefreshCw, color: "text-blue-600", bg: "bg-blue-100" },
  failed: { icon: Ban, color: "text-red-600", bg: "bg-red-100" },
  processing: { icon: RefreshCw, color: "text-indigo-600", bg: "bg-indigo-100" },
  partially_refunded: { icon: RefreshCw, color: "text-orange-600", bg: "bg-orange-100" },
}

const METHOD_LABELS: Record<string, string> = {
  card: "Card",
  cash_on_delivery: "COD",
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  razorpay: "Razorpay",
  stripe: "Stripe",
  cheque: "Cheque",
  other: "Other",
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [methodFilter, setMethodFilter] = useState("")
  const [viewPayment, setViewPayment] = useState<PaymentData | null>(null)
  const [refundPayment, setRefundPayment] = useState<PaymentData | null>(null)
  const [refundAmount, setRefundAmount] = useState("")
  const [refundReason, setRefundReason] = useState("")
  const [refundMethod, setRefundMethod] = useState("original_payment_method")

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (methodFilter) params.set("method", methodFilter)
      const res = await api.getAdminPayments(params.toString()) as { data: PaymentData[]; total: number; totalPages: number }
      setPayments(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setPayments([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, methodFilter])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const handleRefund = async () => {
    if (!refundPayment) return
    const amt = Number(refundAmount)
    if (!amt || amt <= 0) { toast("Enter valid refund amount", "error"); return }
    if (amt > refundPayment.amount) { toast("Refund exceeds payment amount", "error"); return }
    if (!refundReason.trim()) { toast("Refund reason is required", "error"); return }
    try {
      await api.refundAdminPayment(refundPayment.id, { amount: amt, reason: refundReason, method: refundMethod })
      toast(`Refund of ${formatCurrency(amt)} initiated`, "success")
      setRefundPayment(null)
      setRefundAmount("")
      setRefundReason("")
      setRefundMethod("original_payment_method")
      fetchPayments()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to process refund", "error")
    }
  }

  const totalCollected = payments.filter(p => p.status === "completed").reduce((s, p) => s + Number(p.amount), 0)
  const collectedCount = payments.filter(p => p.status === "completed").length
  const totalAmount = payments.reduce((s, p) => s + Number(p.amount), 0)

  const columns: Column<PaymentData>[] = [
    {
      key: "user_id",
      label: "Customer",
      render: (p) => {
        const customerName = p.customer?.name || p.user?.name
        const customerEmail = p.customer?.email || p.user?.email
        return (
          <div>
            <span className="font-mono text-xs font-semibold">#{p.user_id}</span>
            {customerName && <p className="text-[11px] text-gray-700 font-medium truncate max-w-[140px]">{customerName}</p>}
            {customerEmail && <p className="text-[11px] text-gray-500 truncate max-w-[140px]">{customerEmail}</p>}
          </div>
        )
      },
    },
    {
      key: "owner_id",
      label: "Owner",
      render: (p) => (
        <div className="min-w-[120px]">
          <span className="font-mono text-xs font-semibold text-gray-500">#{p.owner_id || "-"}</span>
          {p.owner?.name && <p className="text-[11px] text-gray-700 font-medium truncate max-w-[140px]">{p.owner.name}</p>}
          {p.owner?.email && <p className="text-[11px] text-gray-500 truncate max-w-[140px]">{p.owner.email}</p>}
        </div>
      ),
    },
    {
      key: "method",
      label: "Payment Method",
      render: (p) => (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize">
          <CreditCard className="size-3 text-gray-500" />
          {METHOD_LABELS[p.method] || p.method}
        </span>
      ),
    },
    {
      key: "product_id",
      label: "Product",
      render: (p) => {
        const items = p.orderItems || []
        if (items.length === 0) return <span className="text-xs text-gray-400">-</span>
        if (items.length === 1) {
          return (
            <div>
              <span className="font-mono text-xs font-medium text-blue-600">#{items[0].product_id}</span>
              <p className="text-[11px] text-gray-600 truncate max-w-[150px]">{items[0].product_name}</p>
            </div>
          )
        }
        return (
          <div>
            <span className="text-xs font-medium text-blue-600">{items.length} items</span>
            <p className="text-[11px] text-gray-500 truncate max-w-[150px]">{items[0].product_name}</p>
          </div>
        )
      },
    },
    {
      key: "amount",
      label: "Amount",
      render: (p) => <span className="font-semibold text-sm">{formatCurrency(p.amount)}</span>,
    },
    {
      key: "status",
      label: "Payment Status",
      render: (p) => {
        const cfg = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending
        const Icon = cfg.icon
        return (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}>
            <Icon className="size-3" /> {p.status.replace(/_/g, " ")}
          </span>
        )
      },
    },
    {
      key: "order_paymentStatus",
      label: "Order Status",
      render: (p) => {
        const ps = p.order?.paymentStatus || "unpaid"
        const cfg = STATUS_CONFIG[ps] || { icon: Clock, color: "text-gray-600", bg: "bg-gray-100" }
        const Icon = cfg.icon
        return (
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}>
            <Icon className="size-3" /> {ps.replace(/_/g, " ")}
          </span>
        )
      },
    },
    {
      key: "created_at",
      label: "Date",
      render: (p) => <span className="text-xs text-gray-600">{formatDate(p.created_at)}</span>,
    },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Payments</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">{total} transaction{total !== 1 ? "s" : ""}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard title="Collected" value={formatCurrency(totalCollected)} icon={DollarSign} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Payments" value={String(collectedCount)} icon={CheckCircle} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Total" value={formatCurrency(totalAmount)} icon={CreditCard} iconBg="bg-amber-100 text-amber-600" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-gray-400" />
          <Input
            className={INPUT + " pl-8"}
            placeholder="Search customer, order..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
        <select className={INPUT + " sm:w-auto"} value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1) }}>
          <option value="">All Methods</option>
          <option value="card">Card</option>
          <option value="cash_on_delivery">Cash on Delivery</option>
          <option value="upi">UPI</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="cash">Cash</option>
        </select>
      </div>

      <DataTable columns={columns} data={payments} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const p = r as unknown as PaymentData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewPayment(p)} title="View Details">
                <Eye className="size-4" />
              </Button>
              {p.status === "completed" && (
                <Button variant="ghost" size="icon" onClick={() => { setRefundPayment(p); setRefundAmount(String(p.amount)); setRefundReason("") }} title="Process Refund">
                  <RefreshCw className="size-4 text-blue-500" />
                </Button>
              )}
            </div>
          )
        }}
      />

      {/* View Payment Modal */}
      <Modal open={!!viewPayment} onClose={() => setViewPayment(null)} title="Payment Details" size="lg">
        {viewPayment && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Payment #{viewPayment.id}</p>
              <div className="flex items-center gap-2">
                {(() => {
                  const ps = viewPayment.order?.paymentStatus || "unpaid"
                  const cfg = STATUS_CONFIG[ps] || { icon: Clock, color: "text-gray-600", bg: "bg-gray-100" }
                  const Icon = cfg.icon
                  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}><Icon className="size-3" /> Order: {ps.replace(/_/g, " ")}</span>
                })()}
                {(() => {
                  const cfg = STATUS_CONFIG[viewPayment.status] || STATUS_CONFIG.pending
                  const Icon = cfg.icon
                  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}><Icon className="size-3" /> {viewPayment.status.replace(/_/g, " ")}</span>
                })()}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Customer</p>
                <p className="text-sm font-medium">#{viewPayment.user_id}{viewPayment.customer?.name ? ` — ${viewPayment.customer.name}` : viewPayment.user?.name ? ` — ${viewPayment.user.name}` : ""}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-right">
                <p className="text-[10px] font-medium text-muted-foreground">Amount</p>
                <p className="text-2xl font-bold">{formatCurrency(viewPayment.amount)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Payment Method</p>
                <p className="text-sm font-medium capitalize">{METHOD_LABELS[viewPayment.method] || viewPayment.method}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Order</p>
                <p className="text-sm font-medium font-mono">{viewPayment.order?.orderNumber || `#${viewPayment.order_id}`}</p>
              </div>
            </div>

            {viewPayment.owner && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Owner</p>
                <p className="text-sm font-medium">#{viewPayment.owner_id} — {viewPayment.owner.company || viewPayment.owner.name}</p>
                {viewPayment.owner.email && <p className="text-xs text-gray-500">{viewPayment.owner.email}</p>}
              </div>
            )}

            {viewPayment.orderItems && viewPayment.orderItems.length > 0 && (
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground mb-2">Products</p>
                <div className="space-y-2">
                  {viewPayment.orderItems.map((item, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Package className="size-3.5 text-gray-400" />
                        <div>
                          <span className="font-mono text-xs text-blue-600">#{item.product_id}</span>
                          <span className="ml-1.5 text-xs font-medium">{item.product_name}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-gray-500">x{item.quantity}</span>
                        <span className="ml-2 text-xs font-medium">{formatCurrency(item.price * item.quantity)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewPayment.status === "refunded" && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                <p className="text-[10px] font-medium text-blue-700">Refund Details</p>
                <p className="mt-1 text-sm text-blue-800">Refunded: <span className="font-bold">{formatCurrency(viewPayment.amount)}</span></p>
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <span className="text-sm text-gray-600">Created</span>
              <span className="text-sm font-medium">{formatDate(viewPayment.created_at)}</span>
            </div>

            {viewPayment.status === "completed" && (
              <Button className="w-full" variant="outline" onClick={() => { setViewPayment(null); setRefundPayment(viewPayment); setRefundAmount(String(viewPayment.amount)); setRefundReason("") }}>
                <RefreshCw className="size-4" /> Process Refund
              </Button>
            )}
          </div>
        )}
      </Modal>

      {/* Refund Modal */}
      <Modal open={!!refundPayment} onClose={() => setRefundPayment(null)} title="Process Refund" size="sm">
        {refundPayment && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gray-50 p-3 text-center">
              <p className="text-[10px] font-medium text-muted-foreground">Original Payment</p>
              <p className="text-xl font-bold">{formatCurrency(refundPayment.amount)}</p>
              <p className="text-xs text-gray-500">Payment #{refundPayment.id}</p>
            </div>

            <div>
              <label className={LABEL}>Refund Amount *</label>
              <Input
                className={INPUT}
                type="number"
                max={refundPayment.amount}
                placeholder="0.00"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
              />
              <p className="mt-1 text-xs text-gray-500">Maximum: {formatCurrency(refundPayment.amount)}</p>
            </div>

            <div>
              <label className={LABEL}>Reason *</label>
              <textarea
                className={INPUT + " min-h-[60px] resize-none"}
                placeholder="Reason for refund..."
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
            </div>

            <div>
              <label className={LABEL}>Refund Method</label>
              <select className={INPUT} value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)}>
                <option value="original_payment_method">Original Payment Method</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="wallet">Wallet</option>
                <option value="store_credit">Store Credit</option>
              </select>
            </div>

            <Button className="w-full" onClick={handleRefund}>
              <RefreshCw className="size-4" /> Process Refund
            </Button>
          </div>
        )}
      </Modal>

    </div>
  )
}
