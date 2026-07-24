import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import { Card, CardContent } from "@/components/ui/card"
import { api } from "@/lib/api"
import { CreditCard, TrendingUp, DollarSign, Clock } from "lucide-react"

interface CommissionDashboard {
  totalEarnings?: number
  pendingAmount?: number
  approvedAmount?: number
  paidAmount?: number
  thisMonth?: number
  totalOrders?: number
  commissionRate?: number
}

interface CommissionRecord {
  id: number
  orderNumber?: string
  commissionAmount: number
  status: string
  rate: number
  created_at: string
}

const FALLBACK_DASH: CommissionDashboard = {
  totalEarnings: 42850,
  pendingAmount: 18250,
  approvedAmount: 12600,
  paidAmount: 12000,
  thisMonth: 8400,
  totalOrders: 48,
  commissionRate: 5,
}

const FALLBACK_HISTORY: CommissionRecord[] = [
  { id: 1, orderNumber: "ORD-4001", commissionAmount: 250, status: "pending", rate: 5, created_at: "2026-07-23" },
  { id: 2, orderNumber: "ORD-4000", commissionAmount: 750, status: "approved", rate: 5, created_at: "2026-07-22" },
  { id: 3, orderNumber: "ORD-3999", commissionAmount: 425, status: "paid", rate: 5, created_at: "2026-07-21" },
  { id: 4, orderNumber: "ORD-3998", commissionAmount: 150, status: "paid", rate: 5, created_at: "2026-07-20" },
]

export default function FSOCommissionsPage() {
  const [dashboard, setDashboard] = useState<CommissionDashboard>(FALLBACK_DASH)
  const [history, setHistory] = useState<CommissionRecord[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    Promise.allSettled([
      api.get<{ data: CommissionDashboard }>("/fso/commissions/dashboard"),
      api.get<{ data: CommissionRecord[] }>("/fso/commissions/performance"),
    ]).then(([dashRes]) => {
      if (dashRes.status === "fulfilled") setDashboard(dashRes.value.data as any)
    }).catch(() => {})
  }, [])

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: CommissionRecord[]; total: number; totalPages: number }>(`/fso/commissions/history?page=${page}&limit=20`)
      setHistory(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setHistory(FALLBACK_HISTORY)
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  const columns: Column<CommissionRecord>[] = [
    { key: "orderNumber", label: "Order", render: (c) => <span className="font-medium">{c.orderNumber || `#${c.id}`}</span> },
    { key: "rate", label: "Rate", render: (c) => <span className="text-sm">{c.rate}%</span> },
    { key: "commissionAmount", label: "Commission", render: (c) => <span className="font-bold text-emerald-600">{formatCurrency(c.commissionAmount)}</span> },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "created_at", label: "Date", render: (c) => formatDate(c.created_at) },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Commissions</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">Track your earnings and commission history</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard title="Total Earnings" value={formatCurrency(dashboard.totalEarnings || 0)} icon={DollarSign} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Pending" value={formatCurrency(dashboard.pendingAmount || 0)} icon={Clock} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Approved" value={formatCurrency(dashboard.approvedAmount || 0)} icon={CreditCard} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Paid Out" value={formatCurrency(dashboard.paidAmount || 0)} icon={TrendingUp} iconBg="bg-violet-100 text-violet-600" />
      </div>

      {/* Performance summary */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{dashboard.totalOrders || 0}</p>
              <p className="text-xs text-muted-foreground">Total Orders</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{dashboard.commissionRate || 5}%</p>
              <p className="text-xs text-muted-foreground">Commission Rate</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{formatCurrency(dashboard.thisMonth || 0)}</p>
              <p className="text-xs text-muted-foreground">This Month</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History table */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Commission History</h2>
        <DataTable columns={columns} data={history} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading} />
      </div>
    </div>
  )
}
