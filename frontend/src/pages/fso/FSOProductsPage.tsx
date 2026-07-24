import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import { api } from "@/lib/api"
import { Search, Package, Star } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface FSOProduct {
  id: number
  name: string
  sku: string
  price: number
  stock: number
  category: string
  status: string
  rating?: number
  totalSold?: number
  images?: string
}

const FALLBACK: FSOProduct[] = [
  { id: 1, name: "Wireless Earbuds Pro", sku: "WEP-001", price: 4999, stock: 150, category: "Electronics", status: "active", rating: 4.5, totalSold: 342 },
  { id: 2, name: "Smart Watch X1", sku: "SWX-002", price: 14999, stock: 45, category: "Electronics", status: "active", rating: 4.2, totalSold: 128 },
  { id: 3, name: "USB-C Hub Adapter", sku: "UCH-003", price: 1999, stock: 200, category: "Accessories", status: "active", rating: 4.0, totalSold: 567 },
  { id: 4, name: "Bluetooth Speaker Mini", sku: "BSM-004", price: 2499, stock: 0, category: "Electronics", status: "active", rating: 3.8, totalSold: 89 },
]

export default function FSOProductsPage() {
  const [products, setProducts] = useState<FSOProduct[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (categoryFilter) params.set("category", categoryFilter)
      const res = await api.get<{ data: FSOProduct[]; total: number; totalPages: number }>(`/fso/products?${params.toString()}`)
      setProducts(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setProducts(FALLBACK)
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, categoryFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const columns: Column<FSOProduct>[] = [
    { key: "name", label: "Product", render: (p) => (
      <div className="flex items-center gap-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100">
          <Package className="size-4 text-gray-500" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{p.name}</p>
          <p className="text-[10px] text-muted-foreground">{p.sku}</p>
        </div>
      </div>
    )},
    { key: "price", label: "Price", render: (p) => <span className="font-semibold">{formatCurrency(p.price)}</span> },
    { key: "stock", label: "Stock", render: (p) => (
      <span className={`text-sm font-medium ${p.stock === 0 ? "text-red-500" : p.stock < 20 ? "text-amber-600" : "text-gray-700"}`}>
        {p.stock === 0 ? "Out of Stock" : p.stock}
      </span>
    )},
    { key: "category", label: "Category", render: (p) => <span className="text-sm text-gray-600">{p.category}</span> },
    { key: "rating", label: "Rating", render: (p) => p.rating ? (
      <div className="flex items-center gap-1">
        <Star className="size-3 fill-amber-400 text-amber-400" />
        <span className="text-sm">{p.rating}</span>
      </div>
    ) : "-" },
    { key: "status", label: "Status", render: (p) => <StatusBadge status={p.status} /> },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Product Catalog</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">{total} products available</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <input className={INPUT + " pl-9"} placeholder="Search products..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }}>
          <option value="">All Categories</option>
          <option value="Electronics">Electronics</option>
          <option value="Accessories">Accessories</option>
          <option value="Clothing">Clothing</option>
        </select>
      </div>

      <DataTable columns={columns} data={products} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading} />
    </div>
  )
}
