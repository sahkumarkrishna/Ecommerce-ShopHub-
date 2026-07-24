import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, Check, X, Package, CreditCard, Search } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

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

const FALLBACK: ReturnData[] = [
  { id: 1, returnNumber: "RET-001", order_id: 1001, type: "return", status: "pending", reason: "Defective product", totalRefundAmount: 4500, created_at: "2026-07-22", customer: { name: "Acme Corp" }, order: { orderNumber: "ORD-1001" } },
  { id: 2, returnNumber: "RET-002", order_id: 1002, type: "refund", status: "approved", reason: "Wrong item delivered", totalRefundAmount: 8200, created_at: "2026-07-21", customer: { name: "Global Traders" }, order: { orderNumber: "ORD-1002" } },
  { id: 3, returnNumber: "RET-003", order_id: 1003, type: "return", status: "return_received", reason: "Damaged in transit", totalRefundAmount: 3100, created_at: "2026-07-20", customer: { name: "Retail Plus" }, order: { orderNumber: "ORD-1003" } },
  { id: 4, returnNumber: "RET-004", order_id: 1004, type: "return", status: "refund_processed", reason: "Quality issue", totalRefundAmount: 5600, created_at: "2026-07-19", customer: { name: "Metro Supplies" }, order: { orderNumber: "ORD-1004" } },
  { id: 5, returnNumber: "RET-005", order_id: 1005, type: "refund", status: "rejected", reason: "Change of mind", totalRefundAmount: 2200, created_at: "2026-07-18", customer: { name: "Bright Industries" }, order: { orderNumber: "ORD-1005" } },
]

export default function ReturnsPage() {
  const [returns, setReturns] = useState<ReturnData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewReturn, setViewReturn] = useState<ReturnData | null>(null)
  const [rejectModal, setRejectModal] = useState<ReturnData | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [refundAmount, setRefundAmount] = useState("")

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ReturnData[]; total: number; totalPages: number }>(`/returns?${params.toString()}`)
      setReturns(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setReturns(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchReturns() }, [fetchReturns])

  const handleReturnAction = async (id: number, action: string, body?: Record<string, unknown>) => {
    try {
      await api.put(`/returns/${id}/${action}`, body || {})
      toast(`Return ${action.replace(/-/g, " ")} successfully`, "success")
      fetchReturns()
      setViewReturn(null)
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : `Failed to ${action}`, "error")
    }
  }

  const getActionsForStatus = (ret: ReturnData) => {
    switch (ret.status) {
      case "pending":
        return (
          <>
            <Button size="xs" variant="outline" onClick={() => handleReturnAction(ret.id, "approve")}><Check className="size-3" /> Approve</Button>
            <Button size="xs" variant="outline" onClick={() => { setRejectModal(ret); setRejectReason("") }}><X className="size-3" /> Reject</Button>
          </>
        )
      case "approved":
      case "return_shipped":
        return <Button size="xs" variant="outline" onClick={() => handleReturnAction(ret.id, "receive")}><Package className="size-3" /> Receive</Button>
      case "return_received":
        return <Button size="xs" variant="outline" onClick={() => { setViewReturn(ret); setRefundAmount(String(ret.totalRefundAmount)) }}><CreditCard className="size-3" /> Refund</Button>
      case "refund_processed":
        return <Button size="xs" variant="outline" onClick={() => handleReturnAction(ret.id, "complete")}><Check className="size-3" /> Complete</Button>
      default:
        return null
    }
  }

  const columns: Column<ReturnData>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-medium">{r.returnNumber}</span> },
    { key: "order_id", label: "Order #", render: (r) => r.order?.orderNumber || `#${r.order_id}` },
    { key: "customer", label: "Customer", render: (r) => r.customer?.name || "-" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "totalRefundAmount", label: "Refund", render: (r) => formatCurrency(r.totalRefundAmount) },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Returns</h1>
        <p className="text-sm text-muted-foreground">Manage return and refund requests</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search returns..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="return_received">Return Received</option>
          <option value="refund_processed">Refund Processed</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <DataTable columns={columns} data={returns} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewReturn(r as unknown as ReturnData)}><Eye className="size-4" /></Button>
            {getActionsForStatus(r as unknown as ReturnData)}
          </div>
        )}
      />

      <Modal open={!!viewReturn} onClose={() => { setViewReturn(null); setRefundAmount("") }} title="Return Details" size="lg">
        {viewReturn && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[["Return #", viewReturn.returnNumber], ["Order #", viewReturn.order?.orderNumber || `#${viewReturn.order_id}`], ["Customer", viewReturn.customer?.name || "-"], ["Type", viewReturn.type], ["Status", viewReturn.status], ["Reason", viewReturn.reason], ["Refund Amount", formatCurrency(viewReturn.totalRefundAmount)], ["Date", formatDateTime(viewReturn.created_at)]].map(([l, v]) => (
                <div key={l} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v}</p></div>
              ))}
            </div>
            {viewReturn.status === "return_received" && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-medium text-amber-800 mb-2">Process Refund</p>
                <div className="flex items-end gap-3">
                  <div className="flex-1"><label className={LABEL}>Refund Amount</label><Input type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></div>
                  <Button onClick={() => { handleReturnAction(viewReturn.id, "process-refund", { refundAmount: Number(refundAmount) }); setViewReturn(null) }}>Process Refund</Button>
                </div>
              </div>
            )}
            {viewReturn.items && viewReturn.items.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2">Items</h4>
                <div className="space-y-2">
                  {viewReturn.items.map((item, i) => (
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
    </div>
  )
}
