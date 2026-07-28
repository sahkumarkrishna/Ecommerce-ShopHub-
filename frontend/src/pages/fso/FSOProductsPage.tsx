import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { Eye, Search, Package } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ProductData {
  id: number; name: string; sku: string; price: number; stock: number; status: string; category: string; brand?: string; description?: string
  owner_name?: string; owner_email?: string
}

export default function FSOProductsPage() {
  const [products, setProducts] = useState<ProductData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewProduct, setViewProduct] = useState<ProductData | null>(null)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ProductData[]; total: number; totalPages: number }>(`/fso/products?${params.toString()}`)
      setProducts(res.data as any); setTotal(res.total); setTotalPages(res.totalPages)
    } catch { setProducts([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, search, statusFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const columns: Column<ProductData>[] = [
    { key: "name", label: "Product", render: (p) => <span className="font-medium">{p.name}</span> },
    { key: "sku", label: "SKU", render: (p) => <span className="font-mono text-xs">{p.sku}</span> },
    { key: "price", label: "Price", render: (p) => formatCurrency(p.price) },
    { key: "stock", label: "Stock", render: (p) => <span className={p.stock === 0 ? "text-red-500 font-medium" : p.stock < 20 ? "text-amber-500 font-medium" : ""}>{p.stock}</span> },
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "category", label: "Category" },
    { key: "owner_name", label: "Owner", render: (p) => p.owner_name || "-" },
  ]

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold tracking-tight">Products</h1><p className="text-sm text-muted-foreground">Browse the product catalog</p></div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input placeholder="Search products..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} /></div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}><option value="">All Status</option><option value="active">Active</option><option value="draft">Draft</option><option value="inactive">Inactive</option></select>
      </div>
      <DataTable columns={columns} data={products} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(p) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewProduct(p as unknown as ProductData)}><Eye className="size-4" /></Button></div>)}
      />
      <Modal open={!!viewProduct} onClose={() => setViewProduct(null)} title="Product Details" size="lg">
        {viewProduct && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl bg-blue-100"><Package className="size-6 text-blue-600" /></div>
              <div><p className="text-lg font-bold">{viewProduct.name}</p><p className="text-xs text-muted-foreground">SKU: {viewProduct.sku}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{formatCurrency(viewProduct.price)}</p><p className="text-[10px] text-muted-foreground">Price</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{viewProduct.stock}</p><p className="text-[10px] text-muted-foreground">In Stock</p></div>
            </div>
            {[["Status", <StatusBadge status={viewProduct.status} />], ["Category", viewProduct.category], ["Brand", viewProduct.brand || "-"], ["Owner", viewProduct.owner_name || "-"]].map(([l, v]) => (<div key={l as string} className="flex items-center justify-between rounded-xl bg-gray-50 p-3"><span className="text-sm text-gray-600">{l}</span><span className="text-sm font-medium">{v}</span></div>))}
            {viewProduct.description && <div className="rounded-xl bg-gray-50 p-3"><p className="text-xs font-medium text-gray-500 mb-1">Description</p><p className="text-sm text-gray-700">{viewProduct.description}</p></div>}
          </div>
        )}
      </Modal>
    </div>
  )
}
