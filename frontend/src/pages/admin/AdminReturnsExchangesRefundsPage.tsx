import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import StatCard from "@/components/dashboard/StatCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  RotateCcw, ArrowLeftRight, Wallet, Eye, Check, X, Package,
  CreditCard, Search, Clock, DollarSign, Loader2, Ban,
} from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

type Tab = "returns" | "exchanges" | "refunds"

interface ReturnData {
  id: number
  returnNumber: string
  order_id: number
  type: string
  status: string
  reason: string
  totalRefundAmount: number
  created_at: string
  customer?: { name: string } | null
  order?: { orderNumber: string } | null
  items?: Array<{ name: string; quantity: number; price: number; reason?: string }> | null
}

interface ExchangeData {
  id: number
  return_request_id: number
  old_product_id: number
  new_product_id: number
  exchange_status: string
  exchange_reason: string
  additional_amount: number
  created_at: string
  returnRequest?: { returnNumber: string } | null
}

interface RefundData {
  id: number
  refundNumber: string
  return_id: number
  order_id: number
  customer_id: number
  amount: number
  method: string
  status: string
  reason?: string
  bankName?: string
  bankAccount?: string
  bankHolder?: string
  transactionId?: string
  created_at: string
  updated_at?: string
  customer?: { name: string; email?: string } | null
  return?: { returnNumber: string } | null
  order?: { orderNumber: string } | null
}

interface OverviewStats {
  totalReturns: number
  pendingReturns: number
  totalExchanges: number
  pendingExchanges: number
  totalRefunds: number
  pendingRefunds: number
}

const FALLBACK_RETURNS: ReturnData[] = [
  { id: 1, returnNumber: "RET-001", order_id: 1001, type: "return", status: "pending", reason: "Defective product", totalRefundAmount: 4500, created_at: "2026-07-22", customer: { name: "Acme Corp" }, order: { orderNumber: "ORD-1001" } },
  { id: 2, returnNumber: "RET-002", order_id: 1002, type: "exchange", status: "approved", reason: "Wrong size", totalRefundAmount: 8200, created_at: "2026-07-21", customer: { name: "Global Traders" }, order: { orderNumber: "ORD-1002" } },
]
const FALLBACK_EXCHANGES: ExchangeData[] = [
  { id: 1, return_request_id: 1, old_product_id: 10, new_product_id: 11, exchange_status: "pending", exchange_reason: "Wrong size received", additional_amount: 500, created_at: "2026-07-22" },
]
const FALLBACK_REFUNDS: RefundData[] = [
  { id: 1, refundNumber: "REF-001", return_id: 1, order_id: 1001, customer_id: 1, amount: 4500, method: "bank_transfer", status: "pending", bankName: "HDFC", bankAccount: "****1234", created_at: "2026-07-22", customer: { name: "Acme Corp" }, return: { returnNumber: "RET-001" }, order: { orderNumber: "ORD-1001" } },
]

const METHOD_LABELS: Record<string, string> = {
  bank_transfer: "Bank Transfer", upi: "UPI", wallet: "Wallet",
  store_credit: "Store Credit", original_payment_method: "Original Payment",
}

function normalizeRefund(r: any): RefundData {
  return {
    id: r.id,
    refundNumber: r.refundNumber || `REF-${String(r.id).padStart(3, "0")}`,
    return_id: r.returnRequestId || r.return_request_id || r.return_id || 0,
    order_id: r.orderId || r.order_id || 0,
    customer_id: r.customerId || r.customer_id || 0,
    amount: r.amount || r.refund_amount || 0,
    method: r.method || r.refund_method || "original_payment_method",
    status: r.status || r.refund_status || "pending",
    reason: r.reason || r.refund_reason || "",
    bankName: r.bankName || r.bank_name || "",
    bankAccount: r.bankAccount || r.bank_account_number || "",
    bankHolder: r.bankHolder || r.bank_holder_name || "",
    transactionId: r.transactionId || r.transaction_id || "",
    created_at: r.created_at || "",
    updated_at: r.updated_at || "",
    customer: r.customer || null,
    return: r.return || null,
    order: r.order || null,
  }
}

export default function AdminReturnsExchangesRefundsPage() {
  const [tab, setTab] = useState<Tab>("returns")
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [stats, setStats] = useState<OverviewStats>({ totalReturns: 0, pendingReturns: 0, totalExchanges: 0, pendingExchanges: 0, totalRefunds: 0, pendingRefunds: 0 })

  const [returns, setReturns] = useState<ReturnData[]>([])
  const [exchanges, setExchanges] = useState<ExchangeData[]>([])
  const [refunds, setRefunds] = useState<RefundData[]>([])

  const [viewItem, setViewItem] = useState<any>(null)
  const [rejectModal, setRejectModal] = useState<ReturnData | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [processModal, setProcessModal] = useState<RefundData | null>(null)
  const [cancelModal, setCancelModal] = useState<RefundData | null>(null)
  const [cancelReason, setCancelReason] = useState("")
  const [actionLoading, setActionLoading] = useState(false)
  const [refundAmount, setRefundAmount] = useState("")

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get(`/returns?${params.toString()}`) as any
      setReturns(res.data || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch { setReturns(FALLBACK_RETURNS); setTotal(2); setTotalPages(1) }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchExchanges = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.getExchanges(params.toString()) as any
      setExchanges(res.data || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch { setExchanges(FALLBACK_EXCHANGES); setTotal(1); setTotalPages(1) }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchRefunds = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.getRefunds(params.toString()) as any
      setRefunds((res.data || res).map(normalizeRefund))
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch { setRefunds(FALLBACK_REFUNDS); setTotal(1); setTotalPages(1) }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchStats = useCallback(async () => {
    try {
      const [retRes, retPendingRes, excRes, excPendingRes, refStatsRes] = await Promise.allSettled([
        api.get("/returns?limit=1") as any,
        api.get("/returns?status=pending&limit=1") as any,
        api.getExchanges("limit=1") as any,
        api.getExchanges("status=pending&limit=1") as any,
        api.getRefundStats() as any,
      ])
      const ret = retRes.status === "fulfilled" ? retRes.value : null
      const retPending = retPendingRes.status === "fulfilled" ? retPendingRes.value : null
      const exc = excRes.status === "fulfilled" ? excRes.value : null
      const excPending = excPendingRes.status === "fulfilled" ? excPendingRes.value : null
      const refStats = refStatsRes.status === "fulfilled" ? refStatsRes.value?.data?.overview : null
      setStats({
        totalReturns: ret?.total || 0, pendingReturns: retPending?.total || 0,
        totalExchanges: exc?.total || 0, pendingExchanges: excPending?.total || 0,
        totalRefunds: refStats?.totalRefunds || 0, pendingRefunds: refStats?.pendingCount || 0,
      })
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchStats() }, [fetchStats])

  useEffect(() => { setPage(1) }, [tab])

  useEffect(() => {
    if (tab === "returns") fetchReturns()
    else if (tab === "exchanges") fetchExchanges()
    else fetchRefunds()
  }, [page, statusFilter, search, tab])

  const handleReturnAction = async (id: number, action: string, body?: Record<string, unknown>) => {
    try {
      await api.put(`/returns/${id}/${action}`, body || {})
      toast(`Return ${action.replace(/-/g, " ")} successfully`, "success")
      fetchReturns(); fetchStats(); setViewReturn(null)
    } catch (e: unknown) { toast(e instanceof Error ? e.message : `Failed to ${action}`, "error") }
  }

  const handleProcessRefund = async (refund: RefundData) => {
    setActionLoading(true)
    try {
      await api.processRefundById(refund.id, { amount: refund.amount })
      toast("Refund processed successfully", "success")
      fetchRefunds(); fetchStats(); setProcessModal(null)
    } catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed to process refund", "error") }
    finally { setActionLoading(false) }
  }

  const handleCancelRefund = async (refund: RefundData) => {
    if (!cancelReason.trim()) return
    setActionLoading(true)
    try {
      await api.cancelRefundById(refund.id)
      toast("Refund cancelled successfully", "success")
      fetchRefunds(); fetchStats(); setCancelModal(null); setCancelReason("")
    } catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed to cancel refund", "error") }
    finally { setActionLoading(false) }
  }

  const setViewReturn = (r: ReturnData | null) => { setViewItem(r); setRefundAmount(r ? String(r.totalRefundAmount) : "") }

  const statusOptions = tab === "returns"
    ? ["pending", "approved", "rejected", "return_shipped", "return_received", "refund_processed", "completed"]
    : tab === "exchanges"
      ? ["pending", "approved", "shipped", "delivered", "completed", "cancelled"]
      : ["pending", "processing", "completed", "failed", "cancelled"]

  const tabs: { key: Tab; label: string; icon: any; count: number }[] = [
    { key: "returns", label: "Returns", icon: RotateCcw, count: returns.length },
    { key: "exchanges", label: "Exchanges", icon: ArrowLeftRight, count: exchanges.length },
    { key: "refunds", label: "Refunds", icon: Wallet, count: refunds.length },
  ]

  const returnColumns: Column<ReturnData>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-medium">{r.returnNumber}</span> },
    { key: "order_id", label: "Order", render: (r) => r.order?.orderNumber || `#${r.order_id}` },
    { key: "customer", label: "Customer", render: (r) => r.customer?.name || "-" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "totalRefundAmount", label: "Amount", render: (r) => formatCurrency(r.totalRefundAmount) },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  const exchangeColumns: Column<ExchangeData>[] = [
    { key: "id", label: "ID", render: (e) => <span className="font-medium">EXC-{String(e.id).padStart(3, "0")}</span> },
    { key: "return_request_id", label: "Return #", render: (e) => e.returnRequest?.returnNumber || `#${e.return_request_id}` },
    { key: "old_product_id", label: "Old Product", render: (e) => `#${e.old_product_id}` },
    { key: "new_product_id", label: "New Product", render: (e) => `#${e.new_product_id}` },
    { key: "exchange_status", label: "Status", render: (e) => <StatusBadge status={e.exchange_status} /> },
    { key: "additional_amount", label: "Diff", render: (e) => e.additional_amount ? formatCurrency(e.additional_amount) : "-" },
    { key: "created_at", label: "Date", render: (e) => formatDate(e.created_at) },
  ]

  const refundColumns: Column<RefundData>[] = [
    { key: "refundNumber", label: "Refund #", render: (r) => <span className="font-medium">{r.refundNumber}</span> },
    { key: "return_id", label: "Return", render: (r) => r.return?.returnNumber || `#${r.return_id}` },
    { key: "order_id", label: "Order", render: (r) => r.order?.orderNumber || `#${r.order_id}` },
    { key: "customer_id", label: "Customer", render: (r) => r.customer?.name || `#${r.customer_id}` },
    { key: "amount", label: "Amount", render: (r) => formatCurrency(r.amount) },
    { key: "method", label: "Method", render: (r) => METHOD_LABELS[r.method] || r.method },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ]

  function getReturnActions(r: ReturnData) {
    switch (r.status) {
      case "pending":
        return (
          <>
            <Button size="xs" variant="outline" onClick={() => handleReturnAction(r.id, "approve")}><Check className="size-3" /> Approve</Button>
            <Button size="xs" variant="outline" onClick={() => { setRejectModal(r); setRejectReason("") }}><X className="size-3" /> Reject</Button>
          </>
        )
      case "approved":
      case "return_shipped":
        return <Button size="xs" variant="outline" onClick={() => handleReturnAction(r.id, "receive")}><Package className="size-3" /> Receive</Button>
      case "return_received":
        return <Button size="xs" variant="outline" onClick={() => { setViewReturn(r) }}><CreditCard className="size-3" /> Refund</Button>
      case "refund_processed":
        return <Button size="xs" variant="outline" onClick={() => handleReturnAction(r.id, "complete")}><Check className="size-3" /> Complete</Button>
      default: return null
    }
  }

  function getRefundActions(r: RefundData) {
    switch (r.status) {
      case "pending":
        return (
          <>
            <Button size="xs" variant="outline" onClick={() => setProcessModal(r)}><Check className="size-3" /> Process</Button>
            <Button size="xs" variant="outline" onClick={() => { setCancelModal(r); setCancelReason("") }}><Ban className="size-3" /> Cancel</Button>
          </>
        )
      case "processing":
        return <Button size="xs" variant="outline" onClick={() => setProcessModal(r)}><Check className="size-3" /> Process</Button>
      default: return null
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Returns, Exchanges & Refunds</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Manage all return, exchange, and refund requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard title="Total Returns" value={stats.totalReturns} icon={RotateCcw} iconBg="bg-blue-100" />
        <StatCard title="Pending Returns" value={stats.pendingReturns} icon={Clock} iconBg="bg-amber-100" />
        <StatCard title="Total Exchanges" value={stats.totalExchanges} icon={ArrowLeftRight} iconBg="bg-violet-100" />
        <StatCard title="Pending Exchanges" value={stats.pendingExchanges} icon={Clock} iconBg="bg-amber-100" />
        <StatCard title="Total Refunds" value={stats.totalRefunds} icon={DollarSign} iconBg="bg-emerald-100" />
        <StatCard title="Pending Refunds" value={stats.pendingRefunds} icon={Loader2} iconBg="bg-orange-100" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.key} onClick={() => { setTab(t.key); setStatusFilter(""); setSearch(""); setViewItem(null); setPage(1) }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-all ${tab === t.key ? "bg-white text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <Icon className="size-3.5" /> {t.label} ({t.key === "returns" ? stats.totalReturns : t.key === "exchanges" ? stats.totalExchanges : stats.totalRefunds})
            </button>
          )
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder={`Search ${tab}...`} className="pl-9 h-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          {statusOptions.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </div>

      {/* Table */}
      {tab === "returns" ? (
        <DataTable columns={returnColumns} data={returns} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(r) => (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewReturn(r as unknown as ReturnData)}><Eye className="size-4" /></Button>
              {getReturnActions(r as unknown as ReturnData)}
            </div>
          )}
        />
      ) : tab === "exchanges" ? (
        <DataTable columns={exchangeColumns} data={exchanges} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(e) => (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewItem(e)}><Eye className="size-4" /></Button>
            </div>
          )}
        />
      ) : (
        <DataTable columns={refundColumns} data={refunds} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(r) => (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewItem(r)}><Eye className="size-4" /></Button>
              {getRefundActions(r as unknown as RefundData)}
            </div>
          )}
        />
      )}

      {/* View Return Modal */}
      <Modal open={!!viewItem && tab === "returns"} onClose={() => { setViewItem(null); setRefundAmount("") }} title="Return Details" size="lg">
        {viewItem && tab === "returns" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[["Return #", viewItem.returnNumber], ["Order #", viewItem.order?.orderNumber || `#${viewItem.order_id}`], ["Customer", viewItem.customer?.name || "-"], ["Type", viewItem.type], ["Status", viewItem.status], ["Reason", viewItem.reason], ["Refund Amount", formatCurrency(viewItem.totalRefundAmount)], ["Date", formatDateTime(viewItem.created_at)]].map(([l, v]) => (
                <div key={l} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v}</p></div>
              ))}
            </div>
            {viewItem.status === "return_received" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-medium text-amber-800 mb-2">Process Refund</p>
                <div className="flex items-end gap-3">
                  <div className="flex-1"><label className={LABEL}>Refund Amount</label><Input type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></div>
                  <Button onClick={() => { handleReturnAction(viewItem.id, "process-refund", { refundAmount: Number(refundAmount) }); setViewItem(null) }}>Process Refund</Button>
                </div>
              </div>
            )}
            {viewItem.items && viewItem.items.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Items</h4>
                <div className="space-y-2">
                  {viewItem.items.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-gray-50 p-3 text-sm">
                      <div><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground">Qty: {item.quantity} x {formatCurrency(item.price)}</p></div>
                      <p className="font-medium">{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* View Exchange Modal */}
      <Modal open={!!viewItem && tab === "exchanges"} onClose={() => setViewItem(null)} title="Exchange Details" size="lg">
        {viewItem && tab === "exchanges" && (
          <div className="space-y-3">
            <Row label="Exchange ID" value={`EXC-${String(viewItem.id).padStart(3, "0")}`} />
            <Row label="Return Request" value={viewItem.returnRequest?.returnNumber || `#${viewItem.return_request_id}`} />
            <Row label="Old Product" value={`#${viewItem.old_product_id}`} />
            <Row label="New Product" value={`#${viewItem.new_product_id}`} />
            <Row label="Status" value={<StatusBadge status={viewItem.exchange_status} />} />
            <Row label="Reason" value={viewItem.exchange_reason || "-"} />
            {viewItem.additional_amount != null && viewItem.additional_amount > 0 && <Row label="Price Difference" value={formatCurrency(viewItem.additional_amount)} />}
            <Row label="Date" value={formatDate(viewItem.created_at)} />
          </div>
        )}
      </Modal>

      {/* View Refund Modal */}
      <Modal open={!!viewItem && tab === "refunds"} onClose={() => setViewItem(null)} title="Refund Details" size="lg">
        {viewItem && tab === "refunds" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[["Refund #", viewItem.refundNumber], ["Return #", viewItem.return?.returnNumber || `#${viewItem.return_id}`], ["Order #", viewItem.order?.orderNumber || `#${viewItem.order_id}`], ["Customer", viewItem.customer?.name || `#${viewItem.customer_id}`], ["Amount", formatCurrency(viewItem.amount)], ["Method", METHOD_LABELS[viewItem.method] || viewItem.method], ["Status", viewItem.status], ["Transaction ID", viewItem.transactionId || "-"], ["Created", formatDateTime(viewItem.created_at)], ["Updated", viewItem.updated_at ? formatDateTime(viewItem.updated_at) : "-"]].map(([l, v]) => (
                <div key={l} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v}</p></div>
              ))}
            </div>
            {viewItem.reason && (
              <div className="rounded-lg bg-gray-50 p-3"><p className="text-xs text-muted-foreground mb-1">Reason</p><p className="text-sm">{viewItem.reason}</p></div>
            )}
            {(viewItem.bankName || viewItem.bankAccount || viewItem.bankHolder) && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-center gap-2 mb-3"><CreditCard className="size-4 text-blue-600" /><p className="text-sm font-medium text-blue-800">Bank Details</p></div>
                <div className="grid grid-cols-2 gap-3">
                  {viewItem.bankHolder && <div><p className="text-xs text-blue-600/70">Account Holder</p><p className="text-sm font-medium text-blue-900">{viewItem.bankHolder}</p></div>}
                  {viewItem.bankName && <div><p className="text-xs text-blue-600/70">Bank Name</p><p className="text-sm font-medium text-blue-900">{viewItem.bankName}</p></div>}
                  {viewItem.bankAccount && <div><p className="text-xs text-blue-600/70">Account Number</p><p className="text-sm font-medium text-blue-900">{viewItem.bankAccount}</p></div>}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Return Modal */}
      <Modal open={!!rejectModal} onClose={() => { setRejectModal(null); setRejectReason("") }} title="Reject Return" size="sm">
        {rejectModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Reject return <span className="font-medium text-foreground">{rejectModal.returnNumber}</span>?</p>
            <div><label className={LABEL}>Rejection Reason *</label><Input placeholder="Enter rejection reason..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { setRejectModal(null); setRejectReason("") }}>Cancel</Button>
              <Button variant="destructive" disabled={!rejectReason.trim()} onClick={() => { handleReturnAction(rejectModal.id, "reject", { rejectionReason: rejectReason }); setRejectModal(null) }}>Reject Return</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Process Refund Modal */}
      <Modal open={!!processModal} onClose={() => setProcessModal(null)} title="Process Refund" size="sm">
        {processModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Process refund <span className="font-medium">{processModal.refundNumber}</span>?</p>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-center">
              <p className="text-xs text-emerald-600 mb-1">Refund Amount</p>
              <p className="text-2xl font-bold text-emerald-700">{formatCurrency(processModal.amount)}</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setProcessModal(null)} disabled={actionLoading}>Cancel</Button>
              <Button onClick={() => handleProcessRefund(processModal)} disabled={actionLoading}>{actionLoading ? "Processing..." : "Confirm Process"}</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Refund Modal */}
      <Modal open={!!cancelModal} onClose={() => { setCancelModal(null); setCancelReason("") }} title="Cancel Refund" size="sm">
        {cancelModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Cancel refund <span className="font-medium">{cancelModal.refundNumber}</span> for <span className="font-medium">{formatCurrency(cancelModal.amount)}</span>?</p>
            <div><label className={LABEL}>Cancellation Reason *</label><Input placeholder="Enter reason..." value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { setCancelModal(null); setCancelReason("") }} disabled={actionLoading}>Close</Button>
              <Button variant="destructive" disabled={!cancelReason.trim() || actionLoading} onClick={() => handleCancelRefund(cancelModal)}>{actionLoading ? "Cancelling..." : "Cancel Refund"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between rounded-xl border border-gray-100 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="text-right text-sm font-medium">{value}</div>
    </div>
  )
}
