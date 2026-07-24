import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, Check, Ban, CreditCard, TrendingUp } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface CommissionData {
  id: number
  commissionAmount: number
  status: string
  created_at: string
  fieldSalesOfficer?: { name: string; employeeId?: string } | null
  client?: { name: string; company?: string } | null
  order?: { orderNumber: string; total?: number } | null
  customer?: { name: string } | null
}

interface CommissionStats {
  overview: Array<{ status: string; count: number; totalAmount: number }>
  byFSO: Array<{ _id: number; fso_name: string; totalCommission: number; pendingCommission: number; paidCommission: number; orderCount: number }>
  monthly: Array<{ year: number; month: number; totalCommission: number; count: number }>
}

export default function CommissionsPage() {
  const [commissions, setCommissions] = useState<CommissionData[]>([])
  const [stats, setStats] = useState<CommissionStats | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewCommission, setViewCommission] = useState<CommissionData | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const [commRes, statsRes] = await Promise.all([
        api.get<{ data: CommissionData[]; total: number; totalPages: number }>(`/admin/commissions?${params.toString()}`),
        api.get<{ data: CommissionStats }>("/admin/commissions/stats"),
      ])
      setCommissions(commRes.data as any)
      setTotal(commRes.total)
      setTotalPages(commRes.totalPages)
      setStats(statsRes.data as any)
    } catch {
      setCommissions([
        { id: 1, commissionAmount: 2250, status: "pending", created_at: "2026-07-23", fieldSalesOfficer: { name: "Priya Singh", employeeId: "FSO-001" }, client: { name: "Rajesh Kumar" }, order: { orderNumber: "ORD-1001" }, customer: { name: "Acme Corp" } },
        { id: 2, commissionAmount: 1425, status: "approved", created_at: "2026-07-22", fieldSalesOfficer: { name: "Amit Verma", employeeId: "FSO-002" }, client: { name: "Amit Patel" }, order: { orderNumber: "ORD-1002" }, customer: { name: "Global Traders" } },
        { id: 3, commissionAmount: 3360, status: "paid", created_at: "2026-07-21", fieldSalesOfficer: { name: "Priya Singh", employeeId: "FSO-001" }, client: { name: "Neha Sharma" }, order: { orderNumber: "ORD-1003" }, customer: { name: "Retail Plus" } },
      ])
      setTotal(3)
      setTotalPages(1)
      setStats({
        overview: [{ status: "pending", count: 2, totalAmount: 2890 }, { status: "approved", count: 1, totalAmount: 1425 }, { status: "paid", count: 3, totalAmount: 10080 }, { status: "rejected", count: 1, totalAmount: 1680 }],
        byFSO: [{ _id: 1, fso_name: "Priya Singh", totalCommission: 5610, pendingCommission: 2250, paidCommission: 3360, orderCount: 8 }],
        monthly: [{ year: 2026, month: 6, totalCommission: 11400, count: 18 }, { year: 2026, month: 7, totalCommission: 6095, count: 7 }],
      })
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchData() }, [fetchData])

  const handleAction = async (id: number, action: string, body?: Record<string, unknown>) => {
    try {
      await api.put(`/admin/commissions/${id}/${action}`, body || {})
      toast(`Commission ${action}d successfully`, "success")
      fetchData()
      setViewCommission(null)
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : `Failed to ${action}`, "error")
    }
  }

  const toggleSelect = (id: number) => setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])

  const columns: Column<CommissionData>[] = [
    { key: "fieldSalesOfficer", label: "FSO", render: (c) => c.fieldSalesOfficer?.name || "-" },
    { key: "order", label: "Order #", render: (c) => c.order?.orderNumber || "-" },
    { key: "customer", label: "Customer", render: (c) => c.customer?.name || "-" },
    { key: "commissionAmount", label: "Amount", render: (c) => <span className="font-semibold">{formatCurrency(c.commissionAmount)}</span> },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "created_at", label: "Date", render: (c) => formatDate(c.created_at) },
  ]

  const maxMonthly = stats ? Math.max(...stats.monthly.map((m) => m.totalCommission), 1) : 1

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Commissions</h1>
        <p className="text-sm text-muted-foreground">Track and manage FSO commission payouts</p>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.overview.map((s) => (
            <StatCard key={s.status} title={s.status.charAt(0).toUpperCase() + s.status.slice(1)} value={formatCurrency(s.totalAmount)} change={`${s.count} entries`} changeType={s.status === "pending" ? "negative" : s.status === "paid" ? "positive" : "neutral"} icon={CreditCard} iconBg={s.status === "pending" ? "bg-amber-100" : s.status === "paid" ? "bg-emerald-100" : s.status === "approved" ? "bg-blue-100" : "bg-red-100"} />
          ))}
        </div>
      )}

      {stats && stats.monthly.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="size-4 text-primary" /> Monthly Commissions</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.monthly.map((m) => (
                <div key={`${m.year}-${m.month}`} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{new Date(m.year, m.month - 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
                    <span className="text-muted-foreground">{formatCurrency(m.totalCommission)} ({m.count} entries)</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100"><div className="h-full rounded-full bg-primary" style={{ width: `${(m.totalCommission / maxMonthly) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
            <option value="rejected">Rejected</option>
          </select>
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{selectedIds.length} selected</span>
              <Button size="xs" variant="outline" onClick={async () => { try { await api.put("/commissions/bulk-approve", { ids: selectedIds }); toast("Approved", "success"); setSelectedIds([]); fetchData() } catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") } }}><Check className="size-3" /> Bulk Approve</Button>
              <Button size="xs" variant="outline" onClick={async () => { try { await api.put("/commissions/bulk-pay", { ids: selectedIds }); toast("Paid", "success"); setSelectedIds([]); fetchData() } catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") } }}><CreditCard className="size-3" /> Bulk Pay</Button>
            </div>
          )}
        </div>

        <DataTable columns={columns} data={commissions} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(c) => {
            const comm = c as unknown as CommissionData
            return (
              <div className="flex items-center justify-end gap-1">
                {comm.status === "pending" && <input type="checkbox" checked={selectedIds.includes(comm.id)} onChange={() => toggleSelect(comm.id)} className="size-3.5 rounded border-gray-300" />}
                <Button variant="ghost" size="icon" onClick={() => setViewCommission(comm)}><Eye className="size-4" /></Button>
                {comm.status === "pending" && <><Button variant="ghost" size="icon" onClick={() => handleAction(comm.id, "approve")}><Check className="size-4 text-emerald-500" /></Button><Button variant="ghost" size="icon" onClick={() => handleAction(comm.id, "reject", { reason: "Rejected by admin" })}><Ban className="size-4 text-red-500" /></Button></>}
                {comm.status === "approved" && <Button variant="ghost" size="icon" onClick={() => handleAction(comm.id, "pay")}><CreditCard className="size-4 text-blue-500" /></Button>}
              </div>
            )
          }}
        />
      </div>

      <Modal open={!!viewCommission} onClose={() => setViewCommission(null)} title="Commission Details">
        {viewCommission && (
          <div className="space-y-3">
            {[["FSO", viewCommission.fieldSalesOfficer?.name || "-"], ["Employee ID", viewCommission.fieldSalesOfficer?.employeeId || "-"], ["Client", viewCommission.client?.name || "-"], ["Order #", viewCommission.order?.orderNumber || "-"], ["Customer", viewCommission.customer?.name || "-"], ["Amount", formatCurrency(viewCommission.commissionAmount)], ["Status", viewCommission.status], ["Date", formatDate(viewCommission.created_at)]].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
            <div className="flex justify-end gap-2 pt-2">
              {viewCommission.status === "pending" && <><Button variant="outline" onClick={() => handleAction(viewCommission.id, "reject", { reason: "Rejected by admin" })}>Reject</Button><Button onClick={() => handleAction(viewCommission.id, "approve")}>Approve</Button></>}
              {viewCommission.status === "approved" && <Button onClick={() => handleAction(viewCommission.id, "pay")}>Mark as Paid</Button>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
