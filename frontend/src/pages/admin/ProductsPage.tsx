import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  Eye, Check, Ban, Search, Package, Clock, AlertTriangle,
  ShieldCheck, ShieldX,
} from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ProductData {
  id: number
  name: string
  sku: string
  price: number
  stock: number
  status: string
  approval_status?: string
  approval_note?: string
  approved_at?: string
  category: string
  description?: string
  brand?: string
  owner_id?: number
  owner?: { name: string; email: string; company?: string } | null
}

const FALLBACK: ProductData[] = [
  { id: 1, name: "Industrial Widget A", sku: "IWA-001", price: 1250, stock: 150, status: "active", approval_status: "approved", category: "Industrial", owner: { name: "Rajesh Kumar", email: "rajesh@example.com" } },
  { id: 2, name: "Premium Valve Set", sku: "PVS-002", price: 3400, stock: 45, status: "draft", approval_status: "pending", category: "Plumbing", owner: { name: "Amit Patel", email: "amit@example.com" } },
]

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [approvalFilter, setApprovalFilter] = useState("")
  const [viewProduct, setViewProduct] = useState<ProductData | null>(null)
  const [rejectModal, setRejectModal] = useState<ProductData | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (approvalFilter) params.set("approval_status", approvalFilter)
      const res = await api.get<{ data: ProductData[]; total: number; totalPages: number }>(`/admin/products?${params.toString()}`)
      setProducts(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setProducts(FALLBACK)
      setTotal(2)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, approvalFilter])

  const fetchStats = useCallback(async () => {
    try {
      const [pending, approved, rejected] = await Promise.all([
        api.get(`/admin/products?approval_status=pending&limit=1`).then((r: any) => r.total),
        api.get(`/admin/products?approval_status=approved&limit=1`).then((r: any) => r.total),
        api.get(`/admin/products?approval_status=rejected&limit=1`).then((r: any) => r.total),
      ])
      setStats({ pending, approved, rejected })
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])
  useEffect(() => { fetchStats() }, [fetchStats])

  const handleApprove = async (product: ProductData) => {
    setActionLoading(product.id)
    try {
      await api.put(`/admin/products/${product.id}/approve`)
      toast(`"${product.name}" approved and now live on store`, "success")
      fetchProducts()
      fetchStats()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to approve", "error")
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!rejectModal) return
    setActionLoading(rejectModal.id)
    try {
      await api.put(`/admin/products/${rejectModal.id}/reject`, { reason: rejectReason })
      toast(`"${rejectModal.name}" rejected`, "success")
      setRejectModal(null)
      setRejectReason("")
      fetchProducts()
      fetchStats()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to reject", "error")
    } finally {
      setActionLoading(null)
    }
  }

  const handlePending = async (product: ProductData) => {
    setActionLoading(product.id)
    try {
      await api.pendingProduct(product.id)
      toast(`"${product.name}" set to pending review`, "success")
      fetchProducts()
      fetchStats()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to set pending", "error")
    } finally {
      setActionLoading(null)
    }
  }

  const columns: Column<ProductData>[] = [
    {
      key: "name", label: "Product", render: (p) => (
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[11px] font-bold text-blue-700">
            <Package className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate max-w-[180px]">{p.name}</p>
            <p className="text-[11px] text-muted-foreground">SKU: {p.sku}</p>
          </div>
        </div>
      ),
    },
    { key: "price", label: "Price", render: (p) => <span className="font-semibold">{formatCurrency(p.price)}</span> },
    { key: "stock", label: "Stock", render: (p) => (
      <span className={p.stock === 0 ? "text-red-500 font-bold" : p.stock < 20 ? "text-amber-500 font-bold" : "font-medium"}>{p.stock}</span>
    )},
    { key: "approval_status", label: "Approval", render: (p) => (
      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        p.approval_status === "pending" ? "bg-amber-50 text-amber-700 border-amber-200" :
        p.approval_status === "rejected" ? "bg-red-50 text-red-700 border-red-200" :
        "bg-emerald-50 text-emerald-700 border-emerald-200"
      }`} title={p.approval_note || ""}>
        {p.approval_status === "pending" && <Clock className="size-3" />}
        {p.approval_status === "rejected" && <ShieldX className="size-3" />}
        {p.approval_status === "approved" && <ShieldCheck className="size-3" />}
        {(p.approval_status || "approved").charAt(0).toUpperCase() + (p.approval_status || "approved").slice(1)}
      </span>
    )},
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "category", label: "Category" },
    {
      key: "owner_id", label: "Owner",
      render: (p) => (
        <div className="min-w-[120px]">
          {p.owner?.name && <p className="text-[11px] font-medium truncate max-w-[140px]">{p.owner.name}</p>}
          {p.owner?.company && <p className="text-[10px] text-muted-foreground truncate max-w-[140px]">{p.owner.company}</p>}
        </div>
      ),
    },
  ]

  const pendingProducts = products.filter(p => p.approval_status === "pending")

  return (
    <div className="space-y-5">
      {/* Gradient Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:p-8">
        <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-6 -left-6 size-24 rounded-full bg-white/5" />
        <div className="relative">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Product Approvals</h1>
          <p className="mt-1 text-sm text-blue-100">Review, approve or reject products submitted by sellers</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-3">
        <button onClick={() => { setApprovalFilter(approvalFilter === "pending" ? "" : "pending"); setPage(1) }}
          className={`rounded-xl border p-3 text-left transition-all hover:shadow-md ${approvalFilter === "pending" ? "border-amber-300 bg-amber-50 shadow-sm" : "border-gray-200 bg-white hover:bg-gray-50"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-amber-100"><Clock className="size-4 text-amber-600" /></div>
              <span className="text-sm font-medium text-gray-700">Pending Review</span>
            </div>
            <span className="text-xl font-bold text-amber-600">{stats.pending}</span>
          </div>
        </button>
        <button onClick={() => { setApprovalFilter(approvalFilter === "approved" ? "" : "approved"); setPage(1) }}
          className={`rounded-xl border p-3 text-left transition-all hover:shadow-md ${approvalFilter === "approved" ? "border-emerald-300 bg-emerald-50 shadow-sm" : "border-gray-200 bg-white hover:bg-gray-50"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-100"><Check className="size-4 text-emerald-600" /></div>
              <span className="text-sm font-medium text-gray-700">Approved</span>
            </div>
            <span className="text-xl font-bold text-emerald-600">{stats.approved}</span>
          </div>
        </button>
        <button onClick={() => { setApprovalFilter(approvalFilter === "rejected" ? "" : "rejected"); setPage(1) }}
          className={`rounded-xl border p-3 text-left transition-all hover:shadow-md ${approvalFilter === "rejected" ? "border-red-300 bg-red-50 shadow-sm" : "border-gray-200 bg-white hover:bg-gray-50"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-red-100"><Ban className="size-4 text-red-600" /></div>
              <span className="text-sm font-medium text-gray-700">Rejected</span>
            </div>
            <span className="text-xl font-bold text-red-600">{stats.rejected}</span>
          </div>
        </button>
      </div>

      {/* Pending Quick Actions Banner */}
      {pendingProducts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-100">
              <AlertTriangle className="size-4 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800">{pendingProducts.length} product{pendingProducts.length > 1 ? "s" : ""} awaiting review</p>
              <p className="text-[11px] text-amber-600">Quick actions to approve or reject pending products</p>
            </div>
          </div>
          <div className="space-y-2">
            {pendingProducts.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg bg-white/80 p-3 border border-amber-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-[10px] font-bold text-gray-600">
                    #{p.id}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground">{p.sku} · {formatCurrency(p.price)} · {p.owner?.name || "Unknown"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => handleApprove(p)}
                    disabled={actionLoading === p.id}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white gap-1 text-xs h-8"
                  >
                    {actionLoading === p.id ? (
                      <div className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => { setRejectModal(p); setRejectReason("") }}
                    disabled={actionLoading === p.id}
                    className="gap-1 text-xs h-8"
                  >
                    <Ban className="size-3.5" /> Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search products..." className="pl-9 h-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
        <select className={INPUT + " w-auto"} value={approvalFilter} onChange={(e) => { setApprovalFilter(e.target.value); setPage(1) }}>
          <option value="">All Approval</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Products Table */}
      <DataTable columns={columns} data={products} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(p) => {
          const prod = p as unknown as ProductData
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button variant="ghost" size="icon" onClick={() => setViewProduct(prod)} title="View Details">
                <Eye className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePending(prod)}
                disabled={actionLoading === prod.id || prod.approval_status === "pending"}
                title="Set to Pending"
                className={`gap-1 h-8 text-xs ${prod.approval_status === "pending" ? "border-amber-200 bg-amber-50 text-amber-500 cursor-default" : "border-amber-300 text-amber-600 hover:bg-amber-50 hover:text-amber-700"}`}
              >
                {actionLoading === prod.id ? (
                  <div className="size-3 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                ) : (
                  <Clock className="size-3.5" />
                )}
                {prod.approval_status === "pending" ? "Pending" : "Pending"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleApprove(prod)}
                disabled={actionLoading === prod.id || prod.approval_status === "approved"}
                title="Approve Product"
                className={`gap-1 h-8 text-xs ${prod.approval_status === "approved" ? "border-emerald-200 bg-emerald-50 text-emerald-500 cursor-default" : "border-emerald-300 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"}`}
              >
                {actionLoading === prod.id ? (
                  <div className="size-3 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                ) : (
                  <Check className="size-3.5" />
                )}
                {prod.approval_status === "approved" ? "Approved" : "Approve"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setRejectModal(prod); setRejectReason("") }}
                disabled={actionLoading === prod.id || prod.approval_status === "rejected"}
                title="Reject Product"
                className={`gap-1 h-8 text-xs ${prod.approval_status === "rejected" ? "border-red-200 bg-red-50 text-red-500 cursor-default" : "border-red-300 text-red-500 hover:bg-red-50 hover:text-red-600"}`}
              >
                <Ban className="size-3.5" />
                {prod.approval_status === "rejected" ? "Rejected" : "Reject"}
              </Button>
            </div>
          )
        }}
      />

      {/* View Product Modal */}
      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title="Product Details" size="lg">
        {viewProduct && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gradient-to-r from-blue-500/10 to-indigo-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-blue-100">
                  <Package className="size-5 text-blue-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold truncate">{viewProduct.name}</p>
                  <p className="text-xs text-muted-foreground">SKU: {viewProduct.sku} · ID: #{viewProduct.id}</p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  viewProduct.approval_status === "pending" ? "bg-amber-50 text-amber-700 border-amber-200" :
                  viewProduct.approval_status === "rejected" ? "bg-red-50 text-red-700 border-red-200" :
                  "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}>
                  {(viewProduct.approval_status || "approved").charAt(0).toUpperCase() + (viewProduct.approval_status || "approved").slice(1)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-2xl font-bold">{formatCurrency(viewProduct.price)}</p>
                <p className="text-[10px] text-muted-foreground">Price</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className={`text-2xl font-bold ${viewProduct.stock === 0 ? "text-red-500" : viewProduct.stock < 20 ? "text-amber-500" : ""}`}>{viewProduct.stock}</p>
                <p className="text-[10px] text-muted-foreground">In Stock</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <StatusBadge status={viewProduct.status} />
                <p className="text-[10px] text-muted-foreground mt-1">Status</p>
              </div>
            </div>

            {viewProduct.approval_note && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-xs font-medium text-red-600 mb-1">Rejection Reason</p>
                <p className="text-sm text-red-700">{viewProduct.approval_note}</p>
              </div>
            )}

            {viewProduct.owner && (
              <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <span className="text-sm text-gray-600">Owner</span>
                <div className="text-right">
                  <p className="text-sm font-medium">{viewProduct.owner.name}</p>
                  <p className="text-[10px] text-muted-foreground">{viewProduct.owner.email}</p>
                </div>
              </div>
            )}

            {viewProduct.brand && (
              <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <span className="text-sm text-gray-600">Brand</span>
                <span className="text-sm font-medium">{viewProduct.brand}</span>
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <span className="text-sm text-gray-600">Category</span>
              <span className="text-sm font-medium">{viewProduct.category}</span>
            </div>

            {viewProduct.description && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs font-medium text-gray-500 mb-1">Description</p>
                <p className="text-sm text-gray-700">{viewProduct.description}</p>
              </div>
            )}

            {/* Approve/Reject/Pending Actions */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <p className="text-sm font-semibold text-gray-800 mb-3">Quick Actions</p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 gap-1 border-amber-300 text-amber-600 hover:bg-amber-50"
                  onClick={() => { handlePending(viewProduct); setViewProduct(null) }}
                  disabled={actionLoading === viewProduct.id || viewProduct.approval_status === "pending"}
                >
                  <Clock className="size-4" /> Set Pending
                </Button>
                <Button
                  className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white gap-1"
                  onClick={() => { handleApprove(viewProduct); setViewProduct(null) }}
                  disabled={actionLoading === viewProduct.id || viewProduct.approval_status === "approved"}
                >
                  <Check className="size-4" /> Approve
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 gap-1"
                  onClick={() => { setRejectModal(viewProduct); setViewProduct(null); setRejectReason("") }}
                  disabled={viewProduct.approval_status === "rejected"}
                >
                  <Ban className="size-4" /> Reject
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal open={!!rejectModal} onClose={() => { setRejectModal(null); setRejectReason("") }} title="Reject Product">
        {rejectModal && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-red-50 p-3">
              <AlertTriangle className="size-5 text-red-500 shrink-0" />
              <p className="text-sm text-red-700">
                Rejecting <span className="font-semibold">{rejectModal.name}</span> will hide it from the store. The seller will be notified.
              </p>
            </div>
            <div>
              <label className={LABEL}>Reason for Rejection *</label>
              <textarea className={INPUT + " min-h-[80px] resize-y"} placeholder="Explain why this product is being rejected..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { setRejectModal(null); setRejectReason("") }}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject} disabled={!rejectReason.trim() || actionLoading === rejectModal.id} className="gap-1">
                {actionLoading === rejectModal.id ? (
                  <div className="size-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Ban className="size-3.5" />
                )}
                Reject Product
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
