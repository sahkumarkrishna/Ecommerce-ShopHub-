import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { Eye, CreditCard, TrendingUp } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface CommissionData {
  id: number; commissionAmount: number; status: string; created_at: string
  client?: { name: string; company_name?: string } | null
  order?: { orderNumber: string; total?: number } | null
  customer?: { name: string } | null
}

interface CommissionStats {
  overview: Array<{ status: string; count: number; totalAmount: number }>
  monthly: Array<{ year: number; month: number; totalCommission: number; count: number }>
}

export default function FSOCommissionsPage() {
  const [commissions, setCommissions] = useState<CommissionData[]>([])
  const [stats, setStats] = useState<CommissionStats | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewCommission, setViewCommission] = useState<CommissionData | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const [commRes, statsRes] = await Promise.all([
        api.get<{ data: CommissionData[]; total: number; totalPages: number }>(`/fso/commissions?${params.toString()}`),
        api.get<{ data: CommissionStats }>("/fso/commissions/stats"),
      ])
      setCommissions(commRes.data as any); setTotal(commRes.total); setTotalPages(commRes.totalPages)
      setStats(statsRes.data as any)
    } catch { setCommissions([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, statusFilter])

  useEffect(() => { fetchData() }, [fetchData])

  const columns: Column<CommissionData>[] = [
    { key: "order", label: "Order #", render: (c) => c.order?.orderNumber || "-" },
    { key: "customer", label: "Customer", render: (c) => c.customer?.name || "-" },
    { key: "client", label: "Client", render: (c) => c.client?.name || "-" },
    { key: "commissionAmount", label: "Amount", render: (c) => <span className="font-semibold">{formatCurrency(c.commissionAmount)}</span> },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "created_at", label: "Date", render: (c) => formatDate(c.created_at) },
  ]

  const maxMonthly = stats ? Math.max(...stats.monthly.map((m) => m.totalCommission), 1) : 1

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold tracking-tight">Commissions</h1><p className="text-sm text-muted-foreground">Track your commission earnings</p></div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.overview.map((s) => (
            <StatCard key={s.status} title={s.status.charAt(0).toUpperCase() + s.status.slice(1)} value={formatCurrency(s.totalAmount)} change={`${s.count} entries`} changeType={s.status === "pending" ? "negative" : s.status === "paid" ? "positive" : "neutral"} icon={CreditCard} iconBg={s.status === "pending" ? "bg-amber-100" : s.status === "paid" ? "bg-emerald-100" : "bg-blue-100"} />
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
                    <span className="text-muted-foreground">{formatCurrency(m.totalCommission)} ({m.count})</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100"><div className="h-full rounded-full bg-primary" style={{ width: `${(m.totalCommission / maxMonthly) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="paid">Paid</option>
          <option value="rejected">Rejected</option>
        </select>
        <DataTable columns={columns} data={commissions} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(c) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewCommission(c as unknown as CommissionData)}><Eye className="size-4" /></Button></div>)}
        />
      </div>

      <Modal open={!!viewCommission} onClose={() => setViewCommission(null)} title="Commission Details">
        {viewCommission && (
          <div className="space-y-3">
            {[["Order #", viewCommission.order?.orderNumber || "-"], ["Customer", viewCommission.customer?.name || "-"], ["Client", viewCommission.client?.name || "-"], ["Amount", formatCurrency(viewCommission.commissionAmount)], ["Status", viewCommission.status], ["Date", formatDate(viewCommission.created_at)]].map(([l, v]) => (
              <div key={l as string} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
