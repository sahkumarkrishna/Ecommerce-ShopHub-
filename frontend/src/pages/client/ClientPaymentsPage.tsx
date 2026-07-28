import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { api } from "@/lib/api"
import { CheckCircle2, Clock, CreditCard, AlertCircle } from "lucide-react"

interface Payment {
  id: number
  amount: number
  method: string
  status: string
  created_at: string
  order?: { id: number; orderNumber: string; total: number } | null
}

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

export default function ClientPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: Payment[]; total: number; totalPages: number }>(`/payments/my?${params.toString()}`)
      setPayments((res.data as any) || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch {
      setPayments([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const totalCompleted = payments.filter((p) => p.status === "completed").reduce((sum, p) => sum + (p.amount || 0), 0)
  const totalPending = payments.filter((p) => p.status === "pending").reduce((sum, p) => sum + (p.amount || 0), 0)
  const totalFailed = payments.filter((p) => p.status === "failed").reduce((sum, p) => sum + (p.amount || 0), 0)
  const completedCount = payments.filter((p) => p.status === "completed").length
  const pendingCount = payments.filter((p) => p.status === "pending").length
  const failedCount = payments.filter((p) => p.status === "failed").length

  const columns: Column<Payment>[] = [
    { key: "id", label: "ID", render: (p) => <span className="font-mono text-xs">PAY-{p.id}</span> },
    { key: "order", label: "Order", render: (p) => <span className="font-medium">{p.order?.orderNumber || "-"}</span> },
    { key: "amount", label: "Amount", render: (p) => <span className="font-semibold">{formatCurrency(p.amount)}</span> },
    { key: "method", label: "Method", render: (p) => (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize">
        <CreditCard className="size-3" />
        {p.method?.replace(/_/g, " ") || "N/A"}
      </span>
    )},
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "created_at", label: "Date", render: (p) => formatDate(p.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Payments</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Payment history and status</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Received" value={formatCurrency(totalCompleted)} icon={CheckCircle2} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Pending" value={formatCurrency(totalPending)} icon={Clock} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Failed" value={formatCurrency(totalFailed)} icon={AlertCircle} iconBg="bg-red-100 text-red-600" />
        <StatCard title="Transactions" value={total} icon={CreditCard} iconBg="bg-blue-100 text-blue-600" />
      </div>

      {/* Quick summary row */}
      <div className="flex flex-wrap gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5">
          <div className="size-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-emerald-700">{completedCount} completed</span>
        </div>
        {pendingCount > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5">
            <div className="size-2 rounded-full bg-amber-500" />
            <span className="text-xs font-medium text-amber-700">{pendingCount} pending</span>
          </div>
        )}
        {failedCount > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5">
            <div className="size-2 rounded-full bg-red-500" />
            <span className="text-xs font-medium text-red-700">{failedCount} failed</span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <DataTable columns={columns} data={payments} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading} />
    </div>
  )
}
