import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Trash2, Package } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ClientProduct {
  id: number
  name: string
  sku: string
  price: number
  stock: number
  status: string
  category: string
  brand?: string
  totalSales?: number
  created_at: string
}

const FALLBACK: ClientProduct[] = [
  { id: 1, name: "Wireless Mouse Pro", sku: "WM-001", price: 1299, stock: 45, status: "active", category: "Electronics", brand: "TechBrand", totalSales: 120, created_at: "2026-06-10" },
  { id: 2, name: "Mechanical Keyboard", sku: "MK-002", price: 3499, stock: 12, status: "active", category: "Electronics", brand: "TechBrand", totalSales: 68, created_at: "2026-06-15" },
  { id: 3, name: "USB-C Hub 7-in-1", sku: "UH-003", price: 1999, stock: 3, status: "active", category: "Accessories", totalSales: 45, created_at: "2026-07-01" },
]

export default function ClientProductsPage() {
  const [products, setProducts] = useState<ClientProduct[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewProduct, setViewProduct] = useState<ClientProduct | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: "", sku: "", price: "", stock: "", category: "", description: "" })

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ClientProduct[]; total: number; totalPages: number }>(`/products?${params.toString()}`)
      setProducts(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setProducts(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const handleCreate = async () => {
    if (!form.name || !form.sku || !form.price) {
      toast("Name, SKU, and price are required", "error")
      return
    }
    try {
      await api.post("/products", { ...form, price: Number(form.price), stock: Number(form.stock) || 0 })
      toast("Product created", "success")
      setShowCreate(false)
      setForm({ name: "", sku: "", price: "", stock: "", category: "", description: "" })
      fetchProducts()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create product", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this product?")) return
    try {
      await api.delete(`/products/${id}`)
      toast("Product deleted", "success")
      fetchProducts()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const columns: Column<ClientProduct>[] = [
    { key: "name", label: "Product", render: (p) => <span className="font-medium">{p.name}</span> },
    { key: "sku", label: "SKU", render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
    { key: "price", label: "Price", render: (p) => formatCurrency(p.price) },
    { key: "stock", label: "Stock", render: (p) => <span className={p.stock <= 5 ? "font-semibold text-red-600" : ""}>{p.stock}</span> },
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "category", label: "Category", render: (p) => p.category || "-" },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Products</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} products</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Add Product
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input className={INPUT + " pl-9"} placeholder="Search products..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <DataTable columns={columns} data={products} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewProduct(r as unknown as ClientProduct)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((r as unknown as ClientProduct).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title="Product Details" size="lg">
        {viewProduct && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl bg-blue-100">
                <Package className="size-6 text-blue-600" />
              </div>
              <div>
                <p className="text-lg font-bold">{viewProduct.name}</p>
                <p className="text-xs text-muted-foreground">SKU: {viewProduct.sku}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-2xl font-bold">{formatCurrency(viewProduct.price)}</p>
                <p className="text-[10px] text-muted-foreground">Price</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-2xl font-bold">{viewProduct.stock}</p>
                <p className="text-[10px] text-muted-foreground">In Stock</p>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
              <span className="text-sm text-gray-600">Status</span>
              <StatusBadge status={viewProduct.status} />
            </div>
            {viewProduct.brand && (
              <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3">
                <span className="text-sm text-gray-600">Brand</span>
                <span className="text-sm font-medium">{viewProduct.brand}</span>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Product">
        <div className="space-y-3">
          <div>
            <label className={LABEL}>Name *</label>
            <Input className={INPUT} placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>SKU *</label>
              <Input className={INPUT} placeholder="SKU-001" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div>
              <label className={LABEL}>Price *</label>
              <Input className={INPUT} type="number" placeholder="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Stock</label>
              <Input className={INPUT} type="number" placeholder="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </div>
            <div>
              <label className={LABEL}>Category</label>
              <Input className={INPUT} placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={LABEL}>Description</label>
            <textarea className={INPUT + " min-h-[60px] resize-none"} placeholder="Product description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <Button className="w-full" onClick={handleCreate}>Create Product</Button>
        </div>
      </Modal>
    </div>
  )
}
