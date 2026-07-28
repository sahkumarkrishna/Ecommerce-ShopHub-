import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import {
  DollarSign, Clock, TrendingUp,
  Eye, Percent, ArrowUpRight, Filter,
  CheckCircle2, Calendar, User, Package,
} from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface Commission {
  id: number
  commissionAmount: number
  commissionRate: number
  orderAmount: number
  status: string
  created_at: string
  approvedAt?: string
  paidAt?: string
  rejectionReason?: string
  fieldSalesOfficer?: { id: number; name: string; email: string; employeeId?: string } | null
  customer?: { id: number; name: string; phone?: string; companyName?: string } | null
  order?: { id: number; orderNumber: string; total: number; status: string } | null
}

interface CommStats {
  overview: {
    totalCommissions: number
    totalAmount: number | string
    pendingCount: number
    pendingAmount: number | string
    approvedCount: number
    approvedAmount: number | string
    paidCount: number
    paidAmount: number | string
    rejectedCount: number
    rejectedAmount: number | string
  }
}

export default function ClientCommissionsPage() {
  const [commissions, setCommissions] = useState<Commission[]>([])
  const [stats, setStats] = useState<CommStats["overview"] | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewComm, setViewComm] = useState<Commission | null>(null)

  const fetchCommissions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const [commRes, statsRes] = await Promise.allSettled([
        api.get(`/commissions?${params.toString()}`),
        api.get("/commissions/stats"),
      ])
      if (commRes.status === "fulfilled") {
        const r = commRes.value as any
        setCommissions(r.data || [])
        setTotal(r.total || 0)
        setTotalPages(r.totalPages || 1)
      } else {
        setCommissions([])
        setTotal(0)
      }
      if (statsRes.status === "fulfilled") {
        const s = (statsRes.value as any)?.data
        setStats(s?.overview || null)
      }
    } catch {
      setCommissions([])
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchCommissions() }, [fetchCommissions])

  const statsCards = stats ? [
    { label: "Total Earned", value: formatCurrency(stats.totalAmount), icon: TrendingUp, gradient: "from-emerald-500 to-teal-600", sub: `${stats.totalCommissions || 0} commissions` },
    { label: "Pending", value: formatCurrency(stats.pendingAmount), icon: Clock, gradient: "from-amber-500 to-orange-600", sub: `${stats.pendingCount || 0} awaiting review` },
    { label: "Approved", value: formatCurrency(stats.approvedAmount), icon: CheckCircle2, gradient: "from-blue-500 to-indigo-600", sub: `${stats.approvedCount || 0} ready to pay` },
    { label: "Paid", value: formatCurrency(stats.paidAmount), icon: DollarSign, gradient: "from-violet-500 to-purple-600", sub: `${stats.paidCount || 0} completed` },
  ] : []

  const columns: Column<Commission>[] = [
    {
      key: "fso", label: "FSO", render: (c) => (
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
            {(c.fieldSalesOfficer?.name || "F").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{c.fieldSalesOfficer?.name || "-"}</p>
            {c.fieldSalesOfficer?.employeeId && <p className="text-[10px] text-muted-foreground">{c.fieldSalesOfficer.employeeId}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "customer", label: "Customer", render: (c) => (
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{c.customer?.name || "-"}</p>
          {c.customer?.companyName && <p className="text-[10px] text-muted-foreground truncate">{c.customer.companyName}</p>}
        </div>
      ),
    },
    {
      key: "order", label: "Order", render: (c) => (
        <div className="min-w-0">
          <p className="text-sm font-medium">{c.order?.orderNumber || "-"}</p>
          {c.order?.total != null && <p className="text-[10px] text-muted-foreground">{formatCurrency(c.order.total)}</p>}
        </div>
      ),
    },
    {
      key: "commissionAmount", label: "Commission", render: (c) => (
        <div>
          <p className="text-sm font-bold text-emerald-700">{formatCurrency(c.commissionAmount)}</p>
          <p className="text-[10px] text-muted-foreground flex items-center gap-1"><Percent className="size-2.5" />{c.commissionRate}% of {formatCurrency(c.orderAmount)}</p>
        </div>
      ),
    },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    {
      key: "created_at", label: "Date", render: (c) => (
        <span className="text-xs text-muted-foreground">{formatDate(c.created_at)}</span>
      ),
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Commissions</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Track and manage FSO commissions</p>
        </div>
      </div>

      {/* Stats Cards */}
      {statsCards.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statsCards.map((s) => {
            const Icon = s.icon
            return (
              <Card key={s.label} className="relative overflow-hidden border-0 shadow-sm transition-all hover:shadow-md group">
                <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-[0.04] group-hover:opacity-[0.08] transition-opacity`} />
                <CardContent className="relative p-4 sm:p-5">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">{s.label}</p>
                      <p className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{s.value}</p>
                      {s.sub && <p className="mt-0.5 text-[10px] text-muted-foreground sm:text-xs">{s.sub}</p>}
                    </div>
                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${s.gradient} text-white shadow-md sm:size-12`}>
                      <Icon className="size-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <select className={INPUT + " sm:w-44"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <DataTable columns={columns} data={commissions} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const c = r as unknown as Commission
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" className="size-8" onClick={() => setViewComm(c)}>
                <Eye className="size-4 text-gray-400" />
              </Button>
            </div>
          )
        }}
      />

      {/* Commission Detail Modal */}
      <Modal open={!!viewComm} onClose={() => setViewComm(null)} title="Commission Details">
        {viewComm && (
          <div className="space-y-5">
            {/* Amount Header */}
            <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 p-4">
              <div>
                <p className="text-xs font-medium text-emerald-600 mb-1">Commission Amount</p>
                <p className="text-2xl font-extrabold text-emerald-800">{formatCurrency(viewComm.commissionAmount)}</p>
              </div>
              <StatusBadge status={viewComm.status} className="text-sm px-3 py-1" />
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                  <Percent className="size-3" />
                  <span className="text-[10px] font-medium uppercase">Rate</span>
                </div>
                <p className="text-sm font-bold">{viewComm.commissionRate}%</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                  <ArrowUpRight className="size-3" />
                  <span className="text-[10px] font-medium uppercase">Order Value</span>
                </div>
                <p className="text-sm font-bold">{formatCurrency(viewComm.orderAmount)}</p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                  <User className="size-3" />
                  <span className="text-[10px] font-medium uppercase">FSO</span>
                </div>
                <p className="text-sm font-medium truncate">{viewComm.fieldSalesOfficer?.name || "-"}</p>
                {viewComm.fieldSalesOfficer?.employeeId && <p className="text-[10px] text-muted-foreground">{viewComm.fieldSalesOfficer.employeeId}</p>}
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                  <Package className="size-3" />
                  <span className="text-[10px] font-medium uppercase">Order</span>
                </div>
                <p className="text-sm font-medium">{viewComm.order?.orderNumber || "-"}</p>
              </div>
            </div>

            {/* Customer Info */}
            {viewComm.customer && (
              <div className="rounded-lg border border-gray-100 p-3">
                <p className="text-[10px] font-medium text-muted-foreground uppercase mb-2">Customer</p>
                <p className="text-sm font-medium">{viewComm.customer.name}</p>
                {viewComm.customer.companyName && <p className="text-xs text-muted-foreground">{viewComm.customer.companyName}</p>}
                {viewComm.customer.phone && <p className="text-xs text-muted-foreground">{viewComm.customer.phone}</p>}
              </div>
            )}

            {/* Dates */}
            <div className="space-y-2 border-t border-gray-100 pt-3">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted-foreground"><Calendar className="size-3.5" />Created</span>
                <span className="font-medium">{formatDateTime(viewComm.created_at)}</span>
              </div>
              {viewComm.approvedAt && (
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-emerald-600"><CheckCircle2 className="size-3.5" />Approved</span>
                  <span className="font-medium">{formatDateTime(viewComm.approvedAt)}</span>
                </div>
              )}
              {viewComm.paidAt && (
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-blue-600"><DollarSign className="size-3.5" />Paid</span>
                  <span className="font-medium">{formatDateTime(viewComm.paidAt)}</span>
                </div>
              )}
              {viewComm.rejectionReason && (
                <div className="rounded-lg bg-red-50 p-2.5 mt-2">
                  <p className="text-[10px] font-medium text-red-600 uppercase mb-0.5">Rejection Reason</p>
                  <p className="text-xs text-red-700">{viewComm.rejectionReason}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
