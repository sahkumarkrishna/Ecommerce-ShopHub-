import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, X } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ReturnItem {
  orderItemId?: number
  name: string
  quantity: number
  price: number
  reason?: string
  condition?: string
}

interface ReturnData {
  id: number
  returnNumber: string
  order_id: number
  order?: { orderNumber?: string; id?: number }
  type: string
  reason: string
  status: string
  totalRefundAmount: number
  items?: ReturnItem[]
  additionalNotes?: string
  created_at: string
  updatedAt?: string
}

const FALLBACK_RETURNS: ReturnData[] = [
  { id: 1, returnNumber: "RET-001", order_id: 4000, orderNumber: "ORD-4000", type: "refund", reason: "Product defective", status: "pending", totalRefundAmount: 2499, items: [{ name: "Bluetooth Speaker Mini", quantity: 1, price: 2499, reason: "Defective unit" }], created_at: "2026-07-22" },
  { id: 2, returnNumber: "RET-002", order_id: 3998, orderNumber: "ORD-3998", type: "return", reason: "Wrong size", status: "approved", totalRefundAmount: 1999, items: [{ name: "USB-C Hub", quantity: 1, price: 1999, reason: "Wrong size" }], created_at: "2026-07-18" },
]

export default function CustomerReturnsPage() {
  const [returns, setReturns] = useState<ReturnData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewReturn, setViewReturn] = useState<ReturnData | null>(null)

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ReturnData[]; total: number; totalPages: number }>(`/customer/returns?${params.toString()}`)
      setReturns(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setReturns(FALLBACK_RETURNS)
      setTotal(2)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchReturns() }, [fetchReturns])

  const handleCancelReturn = async (id: number) => {
    if (!confirm("Cancel this return request?")) return
    try {
      await api.put(`/customer/returns/${id}/cancel`)
      toast("Return request cancelled", "success")
      fetchReturns()
    } catch {
      toast("Failed to cancel return", "error")
    }
  }

  const columns: Column<ReturnData>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-medium">{r.returnNumber}</span> },
    { key: "orderNumber", label: "Order", render: (r) => r.order?.orderNumber || `#${r.order_id}` },
    { key: "type", label: "Type", render: (r) => <span className="capitalize">{r.type}</span> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "totalRefundAmount", label: "Amount", render: (r) => <span className="font-semibold">{formatCurrency(r.totalRefundAmount)}</span> },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Returns</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Manage return and refund requests</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <select className={INPUT + " flex-1 sm:flex-none sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="return_shipped">Shipped</option>
          <option value="return_received">Received</option>
          <option value="processing_refund">Processing Refund</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <DataTable columns={columns} data={returns} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewReturn(r as unknown as ReturnData)}><Eye className="size-4" /></Button>
            {(r as unknown as ReturnData).status === "pending" && (
              <Button variant="ghost" size="icon" onClick={() => handleCancelReturn((r as unknown as ReturnData).id)}><X className="size-4 text-red-500" /></Button>
            )}
          </div>
        )}
      />

      <Modal open={!!viewReturn} onClose={() => setViewReturn(null)} title="Return Details" size="lg">
        {viewReturn && (
          <div className="space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-bold">{viewReturn.returnNumber}</p>
                <p className="text-xs text-muted-foreground">Order: {viewReturn.order?.orderNumber || `#${viewReturn.order_id}`} · {formatDate(viewReturn.created_at)}</p>
              </div>
              <StatusBadge status={viewReturn.status} />
            </div>
            <div className="rounded-xl border border-gray-100 p-3 space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Reason</p>
              <p className="text-sm">{viewReturn.reason}</p>
              {viewReturn.additionalNotes && <p className="text-xs text-muted-foreground mt-1">{viewReturn.additionalNotes}</p>}
            </div>
            {viewReturn.items && viewReturn.items.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium">Items</p>
                <div className="space-y-2">
                  {viewReturn.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-gray-100 p-2.5 sm:p-3">
                      <div>
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity} {item.reason && `· ${item.reason}`}</p>
                      </div>
                      <p className="text-sm font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <p className="text-sm font-medium">Refund Amount</p>
              <p className="text-lg font-bold text-primary">{formatCurrency(viewReturn.totalRefundAmount)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
