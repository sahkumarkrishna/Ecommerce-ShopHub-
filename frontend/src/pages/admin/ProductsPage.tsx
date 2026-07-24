import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, Check, Ban, Search } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ProductData {
  id: number
  name: string
  sku: string
  price: number
  stock: number
  status: string
  category: string
  owner?: { name: string; company?: string } | null
}

const FALLBACK: ProductData[] = [
  { id: 1, name: "Industrial Widget A", sku: "IWA-001", price: 1250, stock: 150, status: "active", category: "Industrial", owner: { name: "Rajesh Kumar" } },
  { id: 2, name: "Premium Valve Set", sku: "PVS-002", price: 3400, stock: 45, status: "active", category: "Plumbing", owner: { name: "Amit Patel" } },
  { id: 3, name: "Copper Pipe 1inch", sku: "CP-003", price: 450, stock: 300, status: "active", category: "Plumbing", owner: { name: "Neha Sharma" } },
  { id: 4, name: "Safety Helmet Pro", sku: "SHP-004", price: 890, stock: 0, status: "inactive", category: "Safety", owner: { name: "Vikram Mehta" } },
  { id: 5, name: "LED Work Light", sku: "LWL-005", price: 2100, stock: 80, status: "active", category: "Electrical", owner: { name: "Rajesh Kumar" } },
]

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewProduct, setViewProduct] = useState<ProductData | null>(null)
  const [statusModal, setStatusModal] = useState<ProductData | null>(null)
  const [statusAction, setStatusAction] = useState<"active" | "inactive" | "archived">("active")
  const [statusReason, setStatusReason] = useState("")

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ProductData[]; total: number; totalPages: number }>(`/admin/products?${params.toString()}`)
      setProducts(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setProducts(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const handleUpdateStatus = async () => {
    if (!statusModal) return
    try {
      await api.put(`/admin/products/${statusModal.id}/status`, { status: statusAction, reason: statusReason })
      toast(`Product ${statusAction === "active" ? "approved" : "updated"}`, "success")
      setStatusModal(null)
      setStatusReason("")
      fetchProducts()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const columns: Column<ProductData>[] = [
    { key: "name", label: "Product", render: (p) => <span className="font-medium">{p.name}</span> },
    { key: "sku", label: "SKU", render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
    { key: "price", label: "Price", render: (p) => formatCurrency(p.price) },
    { key: "stock", label: "Stock", render: (p) => (
      <span className={p.stock === 0 ? "text-red-500 font-medium" : p.stock < 20 ? "text-amber-500 font-medium" : ""}>{p.stock}</span>
    )},
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "category", label: "Category" },
    { key: "owner", label: "Owner", render: (p) => p.owner?.name || "-" },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Products</h1>
        <p className="text-sm text-muted-foreground">Manage platform product catalog</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search products..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <DataTable columns={columns} data={products} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(p) => {
          const prod = p as unknown as ProductData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewProduct(prod)}><Eye className="size-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => { setStatusModal(prod); setStatusAction("active") }}><Check className="size-4 text-emerald-500" /></Button>
              <Button variant="ghost" size="icon" onClick={() => { setStatusModal(prod); setStatusAction("inactive") }}><Ban className="size-4 text-red-500" /></Button>
            </div>
          )
        }}
      />

      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title="Product Details">
        {viewProduct && (
          <div className="space-y-3">
            {[["Name", viewProduct.name], ["SKU", viewProduct.sku], ["Price", formatCurrency(viewProduct.price)], ["Stock", String(viewProduct.stock)], ["Status", viewProduct.status], ["Category", viewProduct.category || "-"], ["Owner", viewProduct.owner?.name || "-"]].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!statusModal} onClose={() => { setStatusModal(null); setStatusReason("") }} title="Update Product Status">
        {statusModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Update status for <span className="font-medium text-foreground">{statusModal.name}</span></p>
            <div><label className={LABEL}>New Status</label><select className={INPUT} value={statusAction} onChange={(e) => setStatusAction(e.target.value as typeof statusAction)}><option value="active">Active (Approve)</option><option value="inactive">Inactive (Reject)</option><option value="archived">Archived</option></select></div>
            <div><label className={LABEL}>Reason (optional)</label><Input placeholder="Reason for status change..." value={statusReason} onChange={(e) => setStatusReason(e.target.value)} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => { setStatusModal(null); setStatusReason("") }}>Cancel</Button>
              <Button onClick={handleUpdateStatus} variant={statusAction === "active" ? "default" : "destructive"}>{statusAction === "active" ? "Approve" : statusAction === "inactive" ? "Reject" : "Archive"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
