import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { CheckCircle2, XCircle, DollarSign, Clock, TrendingUp } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface Commission {
  id: number
  fsoName?: string
  customerName?: string
  orderNumber?: string
  commissionAmount: number
  status: string
  rate: number
  created_at: string
}

interface CommStats {
  totalCommissions?: number
  pendingAmount?: number
  approvedAmount?: number
  paidAmount?: number
  totalPending?: number
  totalApproved?: number
  totalPaid?: number
}

const FALLBACK: Commission[] = [
  { id: 1, fsoName: "Rajesh Kumar", customerName: "Rahul Sharma", orderNumber: "ORD-4001", commissionAmount: 250, status: "pending", rate: 5, created_at: "2026-07-23" },
  { id: 2, fsoName: "Priya Singh", customerName: "Priya Patel", orderNumber: "ORD-4000", commissionAmount: 750, status: "approved", rate: 5, created_at: "2026-07-22" },
  { id: 3, fsoName: "Rajesh Kumar", customerName: "Amit Kumar", orderNumber: "ORD-3999", commissionAmount: 425, status: "paid", rate: 5, created_at: "2026-07-21" },
  { id: 4, fsoName: "Priya Singh", customerName: "Sneha Gupta", orderNumber: "ORD-3998", commissionAmount: 150, status: "pending", rate: 5, created_at: "2026-07-20" },
]

const FALLBACK_STATS: CommStats = { totalCommissions: 12450, pendingAmount: 3200, approvedAmount: 4850, paidAmount: 4400, totalPending: 8, totalApproved: 12, totalPaid: 24 }

export default function ClientCommissionsPage() {
  const [commissions, setCommissions] = useState<Commission[]>([])
  const [stats, setStats] = useState<CommStats>(FALLBACK_STATS)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewComm, setViewComm] = useState<Commission | null>(null)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  const fetchCommissions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const [commRes, statsRes] = await Promise.allSettled([
        api.get<{ data: Commission[]; total: number; totalPages: number }>(`/commissions?${params.toString()}`),
        api.get<{ data: CommStats }>("/commissions/stats"),
      ])
      if (commRes.status === "fulfilled") {
        setCommissions(commRes.value.data as any)
        setTotal(commRes.value.total)
        setTotalPages(commRes.value.totalPages)
      } else {
        setCommissions(FALLBACK)
        setTotal(4)
      }
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data as any)
    } catch {
      setCommissions(FALLBACK)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchCommissions() }, [fetchCommissions])

  const approveCommission = async (id: number) => {
    try {
      await api.put(`/commissions/${id}/approve`, { notes: "Approved" })
      toast("Commission approved", "success")
      fetchCommissions()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed", "error")
    }
  }

  const rejectCommission = async (id: number) => {
    const reason = prompt("Rejection reason:")
    if (!reason) return
    try {
      await api.put(`/commissions/${id}/reject`, { reason })
      toast("Commission rejected", "success")
      fetchCommissions()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed", "error")
    }
  }

  const payCommission = async (id: number) => {
    try {
      await api.put(`/commissions/${id}/pay`, { paymentMethod: "bank_transfer", notes: "Paid" })
      toast("Commission marked as paid", "success")
      fetchCommissions()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed", "error")
    }
  }

  const bulkApprove = async () => {
    if (selectedIds.length === 0) return
    try {
      await api.put("/commissions/bulk-approve", { ids: selectedIds })
      toast(`${selectedIds.length} commissions approved`, "success")
      setSelectedIds([])
      fetchCommissions()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed", "error")
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id])
  }

  const columns: Column<Commission>[] = [
    { key: "fsoName", label: "FSO", render: (c) => <span className="font-medium">{c.fsoName || "-"}</span> },
    { key: "customerName", label: "Customer", render: (c) => c.customerName || "-" },
    { key: "orderNumber", label: "Order", render: (c) => c.orderNumber || "-" },
    { key: "commissionAmount", label: "Amount", render: (c) => <span className="font-semibold">{formatCurrency(c.commissionAmount)}</span> },
    { key: "rate", label: "Rate", render: (c) => `${c.rate}%` },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "created_at", label: "Date", render: (c) => formatDate(c.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Commissions</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Manage FSO commissions</p>
        </div>
        {selectedIds.length > 0 && (
          <Button size="sm" onClick={bulkApprove} className="w-full sm:w-auto">
            <CheckCircle2 className="size-4" /> Approve Selected ({selectedIds.length})
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Earned" value={formatCurrency(stats.totalCommissions || 0)} icon={TrendingUp} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Pending" value={formatCurrency(stats.pendingAmount || 0)} icon={Clock} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Approved" value={formatCurrency(stats.approvedAmount || 0)} icon={CheckCircle2} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Paid" value={formatCurrency(stats.paidAmount || 0)} icon={DollarSign} iconBg="bg-violet-100 text-violet-600" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="paid">Paid</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <DataTable columns={columns} data={commissions} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const c = r as unknown as Commission
          return (
            <div className="flex items-center justify-end gap-1">
              <input type="checkbox" checked={selectedIds.includes(c.id)} onChange={() => toggleSelect(c.id)} className="size-3.5 rounded" />
              {c.status === "pending" && (
                <>
                  <Button variant="ghost" size="icon" onClick={() => approveCommission(c.id)}><CheckCircle2 className="size-4 text-emerald-500" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => rejectCommission(c.id)}><XCircle className="size-4 text-red-500" /></Button>
                </>
              )}
              {c.status === "approved" && (
                <Button variant="ghost" size="icon" onClick={() => payCommission(c.id)}><DollarSign className="size-4 text-blue-500" /></Button>
              )}
            </div>
          )
        }}
      />

      <Modal open={!!viewComm} onClose={() => setViewComm(null)} title="Commission Details">
        {viewComm && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold">{formatCurrency(viewComm.commissionAmount)}</p>
              <StatusBadge status={viewComm.status} />
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">FSO</span><span className="font-medium">{viewComm.fsoName || "-"}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Customer</span><span className="font-medium">{viewComm.customerName || "-"}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Order</span><span className="font-medium">{viewComm.orderNumber || "-"}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Rate</span><span className="font-medium">{viewComm.rate}%</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Date</span><span className="font-medium">{formatDate(viewComm.created_at)}</span></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
