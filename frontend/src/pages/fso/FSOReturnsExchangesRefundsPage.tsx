import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { RotateCcw, ArrowLeftRight, Wallet, Eye, Search, Clock, DollarSign } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

type Tab = "returns" | "exchanges" | "refunds"

interface ReturnData { id: number; returnNumber: string; order_id: number; type: string; status: string; reason: string; totalRefundAmount: number; created_at: string; customer_name?: string; order_number?: string }
interface ExchangeData { id: number; return_request_id: number; exchange_status: string; exchange_reason: string; additional_amount: number; created_at: string; return_number?: string }
interface RefundData { id: number; return_request_id: number; refund_amount: number; refund_method: string; status: string; refund_reason?: string; created_at: string; customer_name?: string; order_number?: string; return_number?: string }

const METHOD_LABELS: Record<string, string> = { bank_transfer: "Bank Transfer", upi: "UPI", wallet: "Wallet", store_credit: "Store Credit", original_payment_method: "Original Payment" }

export default function FSOReturnsExchangesRefundsPage() {
  const [tab, setTab] = useState<Tab>("returns")
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [stats, setStats] = useState({ totalReturns: 0, pendingReturns: 0, totalExchanges: 0, pendingExchanges: 0, totalRefunds: 0, pendingRefunds: 0 })

  const [returns, setReturns] = useState<ReturnData[]>([])
  const [exchanges, setExchanges] = useState<ExchangeData[]>([])
  const [refunds, setRefunds] = useState<RefundData[]>([])
  const [viewItem, setViewItem] = useState<any>(null)

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get(`/fso/returns?${params.toString()}`) as any
      setReturns(res.data || []); setTotal(res.total || 0); setTotalPages(res.totalPages || 1)
    } catch { setReturns([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchExchanges = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get(`/fso/exchanges?${params.toString()}`) as any
      setExchanges(res.data || []); setTotal(res.total || 0); setTotalPages(res.totalPages || 1)
    } catch { setExchanges([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, statusFilter])

  const fetchRefunds = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get(`/fso/refunds?${params.toString()}`) as any
      setRefunds(res.data || []); setTotal(res.total || 0); setTotalPages(res.totalPages || 1)
    } catch { setRefunds([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, statusFilter])

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get<{ data: typeof stats }>("/fso/returns-stats")
      setStats(res.data as any)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchStats() }, [fetchStats])
  useEffect(() => { setPage(1) }, [tab])
  useEffect(() => {
    if (tab === "returns") fetchReturns()
    else if (tab === "exchanges") fetchExchanges()
    else fetchRefunds()
  }, [tab, page, statusFilter, search])

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: "returns", label: "Returns", icon: RotateCcw },
    { key: "exchanges", label: "Exchanges", icon: ArrowLeftRight },
    { key: "refunds", label: "Refunds", icon: Wallet },
  ]

  const returnColumns: Column<ReturnData>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-medium">{r.returnNumber}</span> },
    { key: "order_number", label: "Order", render: (r) => r.order_number || `#${r.order_id}` },
    { key: "customer_name", label: "Customer", render: (r) => r.customer_name || "-" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "totalRefundAmount", label: "Amount", render: (r) => formatCurrency(r.totalRefundAmount) },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  const exchangeColumns: Column<ExchangeData>[] = [
    { key: "id", label: "ID", render: (e) => <span className="font-medium">EXC-{String(e.id).padStart(3, "0")}</span> },
    { key: "return_number", label: "Return #", render: (e) => e.return_number || `#${e.return_request_id}` },
    { key: "exchange_status", label: "Status", render: (e) => <StatusBadge status={e.exchange_status} /> },
    { key: "additional_amount", label: "Diff", render: (e) => e.additional_amount ? formatCurrency(e.additional_amount) : "-" },
    { key: "created_at", label: "Date", render: (e) => formatDate(e.created_at) },
  ]

  const refundColumns: Column<RefundData>[] = [
    { key: "id", label: "Refund #", render: (r) => <span className="font-medium">RFN-{String(r.id).padStart(3, "0")}</span> },
    { key: "order_number", label: "Order", render: (r) => r.order_number || "-" },
    { key: "customer_name", label: "Customer", render: (r) => r.customer_name || "-" },
    { key: "refund_amount", label: "Amount", render: (r) => formatCurrency(r.refund_amount) },
    { key: "refund_method", label: "Method", render: (r) => METHOD_LABELS[r.refund_method] || r.refund_method },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-4">
      <div><h1 className="text-xl font-bold tracking-tight sm:text-2xl">Returns, Exchanges & Refunds</h1><p className="text-xs text-muted-foreground sm:text-sm">Manage return, exchange, and refund requests</p></div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard title="Total Returns" value={stats.totalReturns} icon={RotateCcw} iconBg="bg-blue-100" />
        <StatCard title="Pending Returns" value={stats.pendingReturns} icon={Clock} iconBg="bg-amber-100" />
        <StatCard title="Total Exchanges" value={stats.totalExchanges} icon={ArrowLeftRight} iconBg="bg-violet-100" />
        <StatCard title="Pending Exchanges" value={stats.pendingExchanges} icon={Clock} iconBg="bg-amber-100" />
        <StatCard title="Total Refunds" value={stats.totalRefunds} icon={DollarSign} iconBg="bg-emerald-100" />
        <StatCard title="Pending Refunds" value={stats.pendingRefunds} icon={Clock} iconBg="bg-orange-100" />
      </div>

      <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
        {tabs.map((t) => { const Icon = t.icon; return (
          <button key={t.key} onClick={() => { setTab(t.key); setStatusFilter(""); setSearch(""); setViewItem(null); setPage(1) }} className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-all ${tab === t.key ? "bg-white text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            <Icon className="size-3.5" /> {t.label}
          </button>
        )})}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input placeholder={`Search ${tab}...`} className="pl-9 h-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /></div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          {(tab === "returns" ? ["pending", "approved", "rejected", "completed"] : tab === "exchanges" ? ["pending", "approved", "shipped", "delivered", "completed", "cancelled"] : ["pending", "processing", "completed", "failed", "cancelled"]).map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
      </div>

      {tab === "returns" ? (
        <DataTable columns={returnColumns} data={returns} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(r) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewItem(r)}><Eye className="size-4" /></Button></div>)} />
      ) : tab === "exchanges" ? (
        <DataTable columns={exchangeColumns} data={exchanges} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(e) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewItem(e)}><Eye className="size-4" /></Button></div>)} />
      ) : (
        <DataTable columns={refundColumns} data={refunds} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(r) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewItem(r)}><Eye className="size-4" /></Button></div>)} />
      )}

      <Modal open={!!viewItem && tab === "returns"} onClose={() => setViewItem(null)} title="Return Details" size="lg">
        {viewItem && tab === "returns" && (
          <div className="space-y-4">
            {[["Return #", viewItem.returnNumber], ["Order #", viewItem.order_number || `#${viewItem.order_id}`], ["Customer", viewItem.customer_name || "-"], ["Type", viewItem.type], ["Status", viewItem.status], ["Reason", viewItem.reason], ["Refund Amount", formatCurrency(viewItem.totalRefundAmount)], ["Date", formatDate(viewItem.created_at)]].map(([l, v]) => (
              <div key={l as string} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!viewItem && tab === "exchanges"} onClose={() => setViewItem(null)} title="Exchange Details" size="lg">
        {viewItem && tab === "exchanges" && (
          <div className="space-y-3">
            {[["Exchange ID", `EXC-${String(viewItem.id).padStart(3, "0")}`], ["Return Request", viewItem.return_number || `#${viewItem.return_request_id}`], ["Status", viewItem.exchange_status], ["Reason", viewItem.exchange_reason || "-"], ["Price Difference", viewItem.additional_amount ? formatCurrency(viewItem.additional_amount) : "-"], ["Date", formatDate(viewItem.created_at)]].map(([l, v]) => (
              <div key={l as string} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!viewItem && tab === "refunds"} onClose={() => setViewItem(null)} title="Refund Details" size="lg">
        {viewItem && tab === "refunds" && (
          <div className="space-y-3">
            {[["Refund #", `RFN-${String(viewItem.id).padStart(3, "0")}`], ["Return #", viewItem.return_number || "-"], ["Order #", viewItem.order_number || "-"], ["Customer", viewItem.customer_name || "-"], ["Amount", formatCurrency(viewItem.refund_amount)], ["Method", METHOD_LABELS[viewItem.refund_method] || viewItem.refund_method], ["Status", viewItem.status], ["Reason", viewItem.refund_reason || "-"], ["Date", formatDate(viewItem.created_at)]].map(([l, v]) => (
              <div key={l as string} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
