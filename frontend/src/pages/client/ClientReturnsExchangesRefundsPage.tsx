import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import StatCard from "@/components/dashboard/StatCard"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import {
  RotateCcw, ArrowLeftRight, Wallet, Eye, Search, Clock,
  DollarSign, Package, CreditCard, Loader2,
} from "lucide-react"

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

const METHOD_LABELS: Record<string, string> = {
  bank_transfer: "Bank Transfer", upi: "UPI", wallet: "Wallet",
  store_credit: "Store Credit", original_payment_method: "Original Payment",
}

export default function ClientReturnsExchangesRefundsPage() {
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

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<any>(`/returns?${params.toString()}`)
      setReturns(res.data || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch { setReturns([]); setTotal(0); setTotalPages(1) }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchExchanges = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<any>(`/exchanges?${params.toString()}`)
      setExchanges(res.data || [])
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch { setExchanges([]); setTotal(0); setTotalPages(1) }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchRefunds = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<any>(`/refunds?${params.toString()}`)
      setRefunds((res.data || []).map((r: any) => ({
        id: r.id,
        refundNumber: r.refundNumber || `REF-${String(r.id).padStart(3, "0")}`,
        return_id: r.return_id || r.return_request_id || 0,
        order_id: r.order_id || 0,
        customer_id: r.customer_id || 0,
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
      })))
      setTotal(res.total || 0)
      setTotalPages(res.totalPages || 1)
    } catch { setRefunds([]); setTotal(0); setTotalPages(1) }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  const fetchStats = useCallback(async () => {
    try {
      const [retRes, retPendingRes, excRes, excPendingRes, refStatsRes] = await Promise.allSettled([
        api.get("/returns?limit=1") as any,
        api.get("/returns?status=pending&limit=1") as any,
        api.get<any>("/exchanges?limit=1"),
        api.get<any>("/exchanges?status=pending&limit=1"),
        api.get<any>("/refunds/stats"),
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
  useEffect(() => { setPage(1) }, [tab, statusFilter, search])
  useEffect(() => {
    if (tab === "returns") fetchReturns()
    else if (tab === "exchanges") fetchExchanges()
    else fetchRefunds()
  }, [page, statusFilter, search, tab, fetchReturns, fetchExchanges, fetchRefunds])

  const statusOptions = tab === "returns"
    ? ["pending", "approved", "rejected", "return_shipped", "return_received", "refund_processed", "completed"]
    : tab === "exchanges"
      ? ["pending", "approved", "shipped", "delivered", "completed", "cancelled"]
      : ["pending", "processing", "completed", "failed", "cancelled"]

  const tabs: { key: Tab; label: string; icon: any; color: string; count: number }[] = [
    { key: "returns", label: "Returns", icon: RotateCcw, color: "from-blue-500 to-indigo-600", count: stats.totalReturns },
    { key: "exchanges", label: "Exchanges", icon: ArrowLeftRight, color: "from-violet-500 to-purple-600", count: stats.totalExchanges },
    { key: "refunds", label: "Refunds", icon: Wallet, color: "from-emerald-500 to-teal-600", count: stats.totalRefunds },
  ]

  const returnColumns: Column<ReturnData>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-medium">{r.returnNumber}</span> },
    { key: "order_id", label: "Order", render: (r) => r.order?.orderNumber || `#${r.order_id}` },
    { key: "customer", label: "Customer", render: (r) => r.customer?.name || "-" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={r.type || "return"} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "totalRefundAmount", label: "Amount", render: (r) => formatCurrency(r.totalRefundAmount) },
    { key: "created_at", label: "Date", render: (r) => formatDate(r.created_at) },
  ]

  const exchangeColumns: Column<ExchangeData>[] = [
    { key: "id", label: "ID", render: (e) => <span className="font-medium">EXC-{String(e.id).padStart(3, "0")}</span> },
    { key: "return_request_id", label: "Return #", render: (e) => `#${e.return_request_id}` },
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

  return (
    <div className="space-y-5">
      {/* Gradient Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-6 -left-6 size-24 rounded-full bg-white/5" />
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Returns, Exchanges & Refunds</h1>
          <p className="mt-1 text-sm text-blue-100">Track and manage all your return, exchange and refund requests</p>
        </div>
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
      <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button key={t.key} onClick={() => { setTab(t.key); setStatusFilter(""); setSearch(""); setViewItem(null); setPage(1) }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${tab === t.key ? "bg-white text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <Icon className="size-3.5" /> {t.label} <span className="ml-0.5 rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold">{t.count}</span>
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
            <Button variant="ghost" size="icon" onClick={() => setViewItem(r)}><Eye className="size-4" /></Button>
          )}
        />
      ) : tab === "exchanges" ? (
        <DataTable columns={exchangeColumns} data={exchanges} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(e) => (
            <Button variant="ghost" size="icon" onClick={() => setViewItem(e)}><Eye className="size-4" /></Button>
          )}
        />
      ) : (
        <DataTable columns={refundColumns} data={refunds} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
          actions={(r) => (
            <Button variant="ghost" size="icon" onClick={() => setViewItem(r)}><Eye className="size-4" /></Button>
          )}
        />
      )}

      {/* View Return Modal */}
      <Modal open={!!viewItem && tab === "returns"} onClose={() => setViewItem(null)} title="Return Details" size="lg">
        {viewItem && tab === "returns" && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-blue-500/10 to-indigo-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-blue-100">
                  <RotateCcw className="size-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-lg font-bold">{viewItem.returnNumber}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(viewItem.created_at)}</p>
                </div>
                <div className="ml-auto"><StatusBadge status={viewItem.status} /></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                ["Order #", viewItem.order?.orderNumber || `#${viewItem.order_id}`],
                ["Customer", viewItem.customer?.name || "-"],
                ["Type", <StatusBadge status={viewItem.type || "return"} />],
                ["Refund Amount", <span className="text-base font-bold text-emerald-600">{formatCurrency(viewItem.totalRefundAmount)}</span>],
                ["Reason", viewItem.reason],
              ].map(([l, v]) => (
                <div key={String(l)} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v as any}</p></div>
              ))}
            </div>
            {viewItem.items && viewItem.items.length > 0 && (
              <div>
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><Package className="size-4" /> Items</h4>
                <div className="space-y-2">
                  {viewItem.items.map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between rounded-xl bg-gray-50 p-3 text-sm">
                      <div><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground">Qty: {item.quantity} x {formatCurrency(item.price)}</p></div>
                      <p className="font-bold">{formatCurrency(item.price * item.quantity)}</p>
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
          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-violet-500/10 to-purple-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-violet-100">
                  <ArrowLeftRight className="size-5 text-violet-600" />
                </div>
                <div>
                  <p className="text-lg font-bold">EXC-{String(viewItem.id).padStart(3, "0")}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(viewItem.created_at)}</p>
                </div>
                <div className="ml-auto"><StatusBadge status={viewItem.exchange_status} /></div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1"><p className="text-xs text-muted-foreground">Return Request</p><p className="text-sm font-medium">#{viewItem.return_request_id}</p></div>
              <div className="space-y-1"><p className="text-xs text-muted-foreground">Reason</p><p className="text-sm font-medium">{viewItem.exchange_reason || "-"}</p></div>
              <div className="space-y-1"><p className="text-xs text-muted-foreground">Old Product</p><p className="text-sm font-medium">#{viewItem.old_product_id}</p></div>
              <div className="space-y-1"><p className="text-xs text-muted-foreground">New Product</p><p className="text-sm font-medium">#{viewItem.new_product_id}</p></div>
            </div>
            {viewItem.additional_amount != null && viewItem.additional_amount > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                <p className="text-xs text-amber-600 mb-1">Price Difference</p>
                <p className="text-2xl font-bold text-amber-700">{formatCurrency(viewItem.additional_amount)}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* View Refund Modal */}
      <Modal open={!!viewItem && tab === "refunds"} onClose={() => setViewItem(null)} title="Refund Details" size="lg">
        {viewItem && tab === "refunds" && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-100">
                  <Wallet className="size-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-lg font-bold">{viewItem.refundNumber}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(viewItem.created_at)}</p>
                </div>
                <div className="ml-auto"><StatusBadge status={viewItem.status} /></div>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
              <p className="text-xs text-emerald-600 mb-1">Refund Amount</p>
              <p className="text-2xl font-bold text-emerald-700">{formatCurrency(viewItem.amount)}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                ["Return #", viewItem.return?.returnNumber || `#${viewItem.return_id}`],
                ["Order #", viewItem.order?.orderNumber || `#${viewItem.order_id}`],
                ["Customer", viewItem.customer?.name || `#${viewItem.customer_id}`],
                ["Method", METHOD_LABELS[viewItem.method] || viewItem.method],
                ["Transaction ID", viewItem.transactionId || "-"],
                ["Updated", viewItem.updated_at ? formatDateTime(viewItem.updated_at) : "-"],
              ].map(([l, v]) => (
                <div key={String(l)} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v as any}</p></div>
              ))}
            </div>
            {viewItem.reason && (
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="text-xs text-muted-foreground mb-1">Reason</p>
                <p className="text-sm">{viewItem.reason}</p>
              </div>
            )}
            {(viewItem.bankName || viewItem.bankAccount || viewItem.bankHolder) && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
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
    </div>
  )
}
