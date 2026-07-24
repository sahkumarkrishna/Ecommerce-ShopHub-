import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, CreditCard, DollarSign, RefreshCw, CheckCircle, Clock, Ban } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface PaymentData {
  id: number
  transaction_id?: string
  order_number?: string
  order_id?: number
  customer_name: string
  customer_email?: string
  amount: number
  method: string
  status: string
  refund_amount?: number
  refund_reason?: string
  notes?: string
  created_at: string
  updated_at?: string
}

const FALLBACK: PaymentData[] = [
  { id: 1, transaction_id: "TXN-20260720-001", order_number: "ORD-1001", customer_name: "Priya Sharma", amount: 12500, method: "UPI", status: "completed", created_at: "2026-07-20" },
  { id: 2, transaction_id: "TXN-20260721-002", order_number: "ORD-1002", customer_name: "Rahul Patel", amount: 8750, method: "Card", status: "completed", created_at: "2026-07-21" },
  { id: 3, transaction_id: "TXN-20260722-003", order_number: "ORD-1003", customer_name: "Anjali Desai", amount: 4200, method: "NetBanking", status: "pending", created_at: "2026-07-22" },
  { id: 4, transaction_id: "TXN-20260722-004", order_number: "ORD-1004", customer_name: "Vikram Singh", amount: 21000, method: "Card", status: "completed", created_at: "2026-07-22" },
  { id: 5, transaction_id: "TXN-20260718-005", order_number: "ORD-1005", customer_name: "Meena Iyer", amount: 3400, method: "UPI", status: "refunded", refund_amount: 3400, refund_reason: "Customer request", created_at: "2026-07-18" },
  { id: 6, transaction_id: "TXN-20260723-006", order_number: "ORD-1006", customer_name: "Arjun Nair", amount: 6750, method: "COD", status: "failed", created_at: "2026-07-23" },
]

const STATUS_CONFIG: Record<string, { icon: typeof CreditCard; color: string; bg: string }> = {
  completed: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-100" },
  pending: { icon: Clock, color: "text-amber-600", bg: "bg-amber-100" },
  refunded: { icon: RefreshCw, color: "text-blue-600", bg: "bg-blue-100" },
  failed: { icon: Ban, color: "text-red-600", bg: "bg-red-100" },
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewPayment, setViewPayment] = useState<PaymentData | null>(null)
  const [refundPayment, setRefundPayment] = useState<PaymentData | null>(null)
  const [refundAmount, setRefundAmount] = useState("")
  const [refundReason, setRefundReason] = useState("")

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.getAdminPayments(params.toString()) as { data: PaymentData[]; total: number; totalPages: number }
      setPayments(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setPayments(FALLBACK)
      setTotal(6)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const handleRefund = async () => {
    if (!refundPayment) return
    const amt = Number(refundAmount)
    if (!amt || amt <= 0) { toast("Enter valid refund amount", "error"); return }
    if (amt > refundPayment.amount) { toast("Refund exceeds payment amount", "error"); return }
    if (!refundReason.trim()) { toast("Refund reason is required", "error"); return }
    try {
      await api.post(`/payments/${refundPayment.id}/refund`, { amount: amt, reason: refundReason })
      toast(`Refund of ${formatCurrency(amt)} initiated`, "success")
      setRefundPayment(null)
      setRefundAmount("")
      setRefundReason("")
      fetchPayments()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to process refund", "error")
    }
  }

  const totalCollected = payments.filter(p => p.status === "completed").reduce((s, p) => s + p.amount, 0)
  const totalRefunded = payments.filter(p => p.status === "refunded").reduce((s, p) => s + (p.refund_amount || p.amount), 0)
  const pendingAmount = payments.filter(p => p.status === "pending").reduce((s, p) => s + p.amount, 0)

  const columns: Column<PaymentData>[] = [
    { key: "transaction_id", label: "Transaction", render: (p) => <span className="font-mono text-xs font-medium">{p.transaction_id || `PAY-${p.id}`}</span> },
    { key: "customer_name", label: "Customer", render: (p) => <span className="font-medium">{p.customer_name}</span> },
    { key: "order_number", label: "Order", render: (p) => p.order_number ? <span className="font-mono text-xs">{p.order_number}</span> : "-" },
    { key: "amount", label: "Amount", render: (p) => formatCurrency(p.amount) },
    { key: "method", label: "Method", render: (p) => (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize">
        <CreditCard className="size-3" /> {p.method}
      </span>
    )},
    { key: "status", label: "Status", render: (p) => {
      const cfg = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending
      const Icon = cfg.icon
      return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}>
          <Icon className="size-3" /> {p.status}
        </span>
      )
    }},
    { key: "created_at", label: "Date", render: (p) => formatDate(p.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Payments</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">{total} transactions</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard title="Collected" value={formatCurrency(totalCollected)} icon={DollarSign} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Refunded" value={formatCurrency(totalRefunded)} icon={RefreshCw} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Pending" value={formatCurrency(pendingAmount)} icon={Clock} iconBg="bg-amber-100 text-amber-600" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input className={INPUT + " sm:max-w-xs"} placeholder="Search payments..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      <DataTable columns={columns} data={payments} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const p = r as unknown as PaymentData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewPayment(p)} title="View"><Eye className="size-4" /></Button>
              {p.status === "completed" && (
                <Button variant="ghost" size="icon" onClick={() => { setRefundPayment(p); setRefundAmount(String(p.amount)); setRefundReason("") }} title="Refund">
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
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-lg font-bold">{viewPayment.transaction_id || `PAY-${viewPayment.id}`}</p>
              {(() => {
                const cfg = STATUS_CONFIG[viewPayment.status] || STATUS_CONFIG.pending
                const Icon = cfg.icon
                return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cfg.bg} ${cfg.color}`}><Icon className="size-3" /> {viewPayment.status}</span>
              })()}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Customer</p>
                <p className="text-sm font-medium">{viewPayment.customer_name}</p>
                {viewPayment.customer_email && <p className="text-xs text-gray-500">{viewPayment.customer_email}</p>}
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-right">
                <p className="text-[10px] font-medium text-muted-foreground">Amount</p>
                <p className="text-2xl font-bold">{formatCurrency(viewPayment.amount)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Payment Method</p>
                <p className="text-sm font-medium capitalize">{viewPayment.method}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Order</p>
                <p className="text-sm font-medium font-mono">{viewPayment.order_number || "N/A"}</p>
              </div>
            </div>

            {viewPayment.status === "refunded" && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                <p className="text-[10px] font-medium text-blue-700">Refund Details</p>
                <div className="mt-1 flex items-center justify-between">
                  <p className="text-sm text-blue-800">Refunded: <span className="font-bold">{formatCurrency(viewPayment.refund_amount || viewPayment.amount)}</span></p>
                </div>
                {viewPayment.refund_reason && <p className="mt-1 text-xs text-blue-600">Reason: {viewPayment.refund_reason}</p>}
              </div>
            )}

            {viewPayment.notes && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Notes</p>
                <p className="text-sm">{viewPayment.notes}</p>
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
              <p className="text-xs text-gray-500">{refundPayment.transaction_id || `PAY-${refundPayment.id}`}</p>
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

            <Button className="w-full" onClick={handleRefund}>
              <RefreshCw className="size-4" /> Process Refund
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
