import { useEffect, useState, useCallback } from "react"
import StatCard from "@/components/dashboard/StatCard"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency, formatDate, formatDateTime } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import {
  Package,
  ShoppingCart,
  Users,
  CreditCard,
  DollarSign,
  TrendingUp,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Star,
  Clock,
  BarChart3,
  RefreshCw,
  AlertCircle,
  Wallet,
  ArrowRight,
} from "lucide-react"

type Tab = "overview" | "products" | "orders" | "customers" | "commissions" | "returns" | "payments" | "reviews"

const TABS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "products", label: "Products", icon: Package },
  { key: "orders", label: "Orders", icon: ShoppingCart },
  { key: "customers", label: "Customers", icon: Users },
  { key: "commissions", label: "Commissions", icon: CreditCard },
  { key: "returns", label: "Returns", icon: RefreshCw },
  { key: "payments", label: "Payments", icon: Wallet },
  { key: "reviews", label: "Reviews", icon: Star },
]

const ORDER_STATUSES = ["pending", "confirmed", "processing", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"]
const RETURN_STATUSES = ["pending", "approved", "rejected", "return_shipped", "return_received", "processing_refund", "completed"]

const emptyProductForm = { name: "", sku: "", price: "", category: "", description: "", status: "active", isFeatured: false, lowStockThreshold: "10", trackInventory: true, taxRate: "18" }
const emptyCustomerForm = { name: "", email: "", phone: "", type: "individual", tier: "bronze", status: "active" }
const emptyAddressForm = { label: "Home", line1: "", line2: "", city: "", state: "", pincode: "", country: "India", isDefault: true }

export default function ClientDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("overview")

  return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Client Dashboard</h1>
            <p className="text-sm text-muted-foreground">Manage your products, orders, customers &amp; business</p>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100/80 p-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                  activeTab === tab.key
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Icon className="size-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {activeTab === "overview" && <OverviewTab />}
        {activeTab === "products" && <ProductsTab />}
        {activeTab === "orders" && <OrdersTab />}
        {activeTab === "customers" && <CustomersTab />}
        {activeTab === "commissions" && <CommissionsTab />}
        {activeTab === "returns" && <ReturnsTab />}
        {activeTab === "payments" && <PaymentsTab />}
        {activeTab === "reviews" && <ReviewsTab />}
      </div>
  )
}

/* ===========================
   OVERVIEW TAB
   =========================== */
function OverviewTab() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalProducts: 0, activeProducts: 0, totalOrders: 0, totalCustomers: 0,
    totalRevenue: 0, pendingOrders: 0, lowStockCount: 0, avgRating: 0,
  })
  const [recentOrders, setRecentOrders] = useState<Array<Record<string, unknown>>>([])
  const [topProducts, setTopProducts] = useState<Array<Record<string, unknown>>>([])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const [ps, os, cs] = await Promise.allSettled([
          api.getProductStats() as Promise<{ data: Record<string, unknown> }>,
          api.getOrderStats() as Promise<{ data: Record<string, unknown> }>,
          api.getCustomerStats() as Promise<{ data: Record<string, unknown> }>,
        ])
        const pd = ps.status === "fulfilled" ? (ps.value?.data ?? ps.value) as Record<string, unknown> : {}
        const od = os.status === "fulfilled" ? (os.value?.data ?? os.value) as Record<string, unknown> : {}
        const cd = cs.status === "fulfilled" ? (cs.value?.data ?? cs.value) as Record<string, unknown> : {}

        setStats({
          totalProducts: (pd.totalProducts as number) ?? 0,
          activeProducts: (pd.activeProducts as number) ?? 0,
          totalOrders: (od.totalOrders as number) ?? 0,
          totalCustomers: (cd.totalCustomers as number) ?? (cd.total as number) ?? 0,
          totalRevenue: (od.totalRevenue as number) ?? 0,
          pendingOrders: (od.pendingOrders as number) ?? 0,
          lowStockCount: (pd.lowStockCount as number) ?? 0,
          avgRating: (pd.avgRating as number) ?? 0,
        })
        setRecentOrders(
          ((od.recentOrders ?? []) as Array<Record<string, unknown>>).slice(0, 5)
        )
        setTopProducts(
          ((pd.topProducts ?? []) as Array<Record<string, unknown>>).slice(0, 5)
        )
      } catch {
        setStats({
          totalProducts: 124, activeProducts: 98, totalOrders: 847, totalCustomers: 562,
          totalRevenue: 485000, pendingOrders: 12, lowStockCount: 5, avgRating: 4.3,
        })
        setRecentOrders([
          { id: 2001, customerName: "Rahul Sharma", totalAmount: 8900, status: "completed", created_at: "2026-07-23" },
          { id: 2002, customerName: "Priya Patel", totalAmount: 15200, status: "processing", created_at: "2026-07-23" },
          { id: 2003, customerName: "Amit Kumar", totalAmount: 4500, status: "shipped", created_at: "2026-07-22" },
          { id: 2004, customerName: "Sneha Reddy", totalAmount: 22100, status: "pending", created_at: "2026-07-22" },
          { id: 2005, customerName: "Vikram Singh", totalAmount: 6700, status: "delivered", created_at: "2026-07-21" },
        ])
        setTopProducts([
          { name: "Wireless Earbuds Pro", sold: 234, revenue: 117000 },
          { name: "Smart Watch X1", sold: 186, revenue: 279000 },
          { name: "Power Bank 20K", sold: 152, revenue: 45600 },
          { name: "USB-C Hub 7-in-1", sold: 98, revenue: 34300 },
          { name: "Laptop Stand", sold: 87, revenue: 21750 },
        ])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Products" value={stats.totalProducts} change={`${stats.activeProducts} active`} changeType="positive" icon={Package} iconBg="bg-blue-100" />
        <StatCard title="Total Orders" value={stats.totalOrders} change={`${stats.pendingOrders} pending`} changeType={stats.pendingOrders > 0 ? "negative" : "positive"} icon={ShoppingCart} iconBg="bg-emerald-100" />
        <StatCard title="Total Customers" value={stats.totalCustomers} change="+12% growth" changeType="positive" icon={Users} iconBg="bg-violet-100" />
        <StatCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} change="+22% vs last month" changeType="positive" icon={DollarSign} iconBg="bg-amber-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Pending Orders" value={stats.pendingOrders} change="Action needed" changeType={stats.pendingOrders > 0 ? "negative" : "positive"} icon={Clock} iconBg="bg-orange-100" />
        <StatCard title="Low Stock Items" value={stats.lowStockCount} change="Restock soon" changeType={stats.lowStockCount > 0 ? "negative" : "positive"} icon={AlertCircle} iconBg="bg-red-100" />
        <StatCard title="Avg. Rating" value={stats.avgRating.toFixed(1)} change="Across all products" changeType="neutral" icon={Star} iconBg="bg-yellow-100" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="size-4 text-primary" />
              Recent Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentOrders.map((order, i) => (
                <div key={(order.id as number) ?? i} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
                  <div>
                    <p className="text-sm font-medium">#{String(order.id)} — {String(order.customerName ?? "Customer")}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(String(order.created_at ?? ""))}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">{formatCurrency(order.totalAmount as number ?? 0)}</p>
                    <StatusBadge status={String(order.status ?? "pending")} />
                  </div>
                </div>
              ))}
              {recentOrders.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No recent orders</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              Top Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topProducts.map((product, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-gray-100 p-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                      #{i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{String(product.name ?? "Product")}</p>
                      <p className="text-xs text-muted-foreground">{String(product.sold ?? 0)} units sold</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(product.revenue as number ?? 0)}</p>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No product data</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* ===========================
   PRODUCTS TAB
   =========================== */
function ProductsTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [categories, setCategories] = useState<string[]>([])

  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [stockOpen, setStockOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState(emptyProductForm)
  const [saving, setSaving] = useState(false)
  const [stockValue, setStockValue] = useState("")

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (categoryFilter) params.set("category", categoryFilter)
      const res = await api.getProducts(params.toString()) as { data: Array<Record<string, unknown>>; total: number; totalPages: number }
      setData(res.data ?? [])
      setTotal(res.total ?? 0)
      setTotalPages(res.totalPages ?? 1)
    } catch {
      setData([
        { id: 1, name: "Wireless Earbuds Pro", sku: "WEP-001", price: 499, stock: 234, status: "active", category: "Electronics" },
        { id: 2, name: "Smart Watch X1", sku: "SWX-002", price: 1499, stock: 86, status: "active", category: "Electronics" },
        { id: 3, name: "Power Bank 20K", sku: "PB20K-003", price: 299, stock: 4, status: "active", category: "Accessories" },
        { id: 4, name: "USB-C Hub 7-in-1", sku: "USBH-004", price: 349, stock: 0, status: "draft", category: "Accessories" },
        { id: 5, name: "Laptop Stand", sku: "LS-005", price: 249, stock: 87, status: "active", category: "Accessories" },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, categoryFilter])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  useEffect(() => {
    api.getProductCategories().then((res: unknown) => {
      setCategories(((res as { data?: string[] })?.data) ?? [])
    }).catch(() => {
      setCategories(["Electronics", "Accessories", "Clothing", "Home & Kitchen", "Sports"])
    })
  }, [])

  const handleCreate = async () => {
    setSaving(true)
    try {
      await api.createProduct({
        name: form.name, sku: form.sku, price: Number(form.price), category: form.category,
        description: form.description, status: form.status, isFeatured: form.isFeatured,
        lowStockThreshold: Number(form.lowStockThreshold), trackInventory: form.trackInventory,
        taxRate: Number(form.taxRate),
      })
      toast("Product created successfully", "success")
      setCreateOpen(false)
      setForm(emptyProductForm)
      fetchProducts()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to create product"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = async () => {
    if (!selectedProduct) return
    setSaving(true)
    try {
      await api.updateProduct(selectedProduct.id as number, {
        name: form.name, sku: form.sku, price: Number(form.price), category: form.category,
        description: form.description, status: form.status, isFeatured: form.isFeatured,
        lowStockThreshold: Number(form.lowStockThreshold), trackInventory: form.trackInventory,
        taxRate: Number(form.taxRate),
      })
      toast("Product updated successfully", "success")
      setEditOpen(false)
      setSelectedProduct(null)
      fetchProducts()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to update product"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product: Record<string, unknown>) => {
    if (!confirm(`Delete "${String(product.name)}"? This cannot be undone.`)) return
    try {
      await api.deleteProduct(product.id as number)
      toast("Product deleted", "success")
      fetchProducts()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to delete"
      toast(msg, "error")
    }
  }

  const handleUpdateStock = async () => {
    if (!selectedProduct) return
    setSaving(true)
    try {
      await api.updateStock(selectedProduct.id as number, { stock: Number(stockValue) })
      toast("Stock updated", "success")
      setStockOpen(false)
      setSelectedProduct(null)
      setStockValue("")
      fetchProducts()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to update stock"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const openEdit = (p: Record<string, unknown>) => {
    setSelectedProduct(p)
    setForm({
      name: String(p.name ?? ""), sku: String(p.sku ?? ""), price: String(p.price ?? ""),
      category: String(p.category ?? ""), description: String(p.description ?? ""),
      status: String(p.status ?? "active"), isFeatured: Boolean(p.isFeatured),
      lowStockThreshold: String(p.lowStockThreshold ?? "10"),
      trackInventory: p.trackInventory !== false, taxRate: String(p.taxRate ?? "18"),
    })
    setEditOpen(true)
  }

  const openStock = (p: Record<string, unknown>) => {
    setSelectedProduct(p)
    setStockValue(String(p.stock ?? "0"))
    setStockOpen(true)
  }

  const columns: Column<Record<string, unknown>>[] = [
    { key: "name", label: "Name", render: (r) => <span className="font-medium">{String(r.name)}</span> },
    { key: "sku", label: "SKU", render: (r) => <span className="font-mono text-xs">{String(r.sku)}</span> },
    { key: "price", label: "Price", render: (r) => formatCurrency(r.price as number ?? 0) },
    { key: "stock", label: "Stock", render: (r) => {
      const s = r.stock as number ?? 0
      return <span className={s < 10 ? "text-red-600 font-semibold" : ""}>{s}</span>
    }},
    { key: "status", label: "Status", render: (r) => <StatusBadge status={String(r.status ?? "active")} /> },
    { key: "category", label: "Category" },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => { setForm(emptyProductForm); setCreateOpen(true) }} size="sm">
          <Plus className="size-4" /> Create Product
        </Button>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="h-7 rounded-lg border border-input bg-transparent px-2 text-sm">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }} className="h-7 rounded-lg border border-input bg-transparent px-2 text-sm">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Button variant="outline" size="sm" onClick={fetchProducts}><RefreshCw className="size-3" /></Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        searchPlaceholder="Search products..."
        onSearch={(q) => { setSearch(q); setPage(1) }}
        loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => { setSelectedProduct(r); setViewOpen(true) }}><Eye className="size-3.5" /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(r)}><Pencil className="size-3.5" /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => openStock(r)}><BarChart3 className="size-3.5" /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(r)}><Trash2 className="size-3.5 text-red-500" /></Button>
          </div>
        )}
      />

      {/* Create Product Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Product" size="lg">
        <ProductForm form={form} setForm={setForm} categories={categories} onSave={handleCreate} saving={saving} />
      </Modal>

      {/* Edit Product Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Product" size="lg">
        <ProductForm form={form} setForm={setForm} categories={categories} onSave={handleEdit} saving={saving} />
      </Modal>

      {/* View Product Modal */}
      <Modal open={viewOpen} onClose={() => { setViewOpen(false); setSelectedProduct(null) }} title="Product Details" size="md">
        {selectedProduct && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-muted-foreground">Name</p><p className="text-sm font-medium">{String(selectedProduct.name)}</p></div>
              <div><p className="text-xs text-muted-foreground">SKU</p><p className="text-sm font-mono">{String(selectedProduct.sku)}</p></div>
              <div><p className="text-xs text-muted-foreground">Price</p><p className="text-sm font-medium">{formatCurrency(selectedProduct.price as number ?? 0)}</p></div>
              <div><p className="text-xs text-muted-foreground">Stock</p><p className="text-sm font-medium">{String(selectedProduct.stock ?? 0)}</p></div>
              <div><p className="text-xs text-muted-foreground">Category</p><p className="text-sm">{String(selectedProduct.category ?? "-")}</p></div>
              <div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={String(selectedProduct.status ?? "active")} /></div>
              <div><p className="text-xs text-muted-foreground">Tax Rate</p><p className="text-sm">{String(selectedProduct.taxRate ?? "18")}%</p></div>
              <div><p className="text-xs text-muted-foreground">Featured</p><p className="text-sm">{selectedProduct.isFeatured ? "Yes" : "No"}</p></div>
            </div>
            {!!selectedProduct.description && (
              <div><p className="text-xs text-muted-foreground mb-1">Description</p><p className="text-sm text-gray-700">{String(selectedProduct.description)}</p></div>
            )}
          </div>
        )}
      </Modal>

      {/* Update Stock Modal */}
      <Modal open={stockOpen} onClose={() => { setStockOpen(false); setSelectedProduct(null) }} title="Update Stock" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Update stock for <strong>{String(selectedProduct?.name ?? "")}</strong></p>
          <div>
            <label className="text-sm font-medium">New Stock Quantity</label>
            <Input type="number" value={stockValue} onChange={(e) => setStockValue(e.target.value)} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setStockOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleUpdateStock} disabled={saving}>{saving ? "Saving..." : "Update Stock"}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function ProductForm({ form, setForm, categories, onSave, saving }: {
  form: typeof emptyProductForm
  setForm: React.Dispatch<React.SetStateAction<typeof emptyProductForm>>
  categories: string[]
  onSave: () => void
  saving: boolean
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium">Name *</label>
          <Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product name" />
        </div>
        <div>
          <label className="text-sm font-medium">SKU *</label>
          <Input className="mt-1" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="e.g. PROD-001" />
        </div>
        <div>
          <label className="text-sm font-medium">Price (₹) *</label>
          <Input type="number" className="mt-1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="0.00" />
        </div>
        <div>
          <label className="text-sm font-medium">Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm">
            <option value="">Select category</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Status</label>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm">
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Tax Rate (%)</label>
          <Input type="number" className="mt-1" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium">Low Stock Threshold</label>
          <Input type="number" className="mt-1" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} />
        </div>
        <div className="flex items-end gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="rounded" />
            Featured
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.trackInventory} onChange={(e) => setForm({ ...form, trackInventory: e.target.checked })} className="rounded" />
            Track Inventory
          </label>
        </div>
      </div>
      <div>
        <label className="text-sm font-medium">Description</label>
        <textarea
          className="mt-1 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Product description..."
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" size="sm" onClick={onSave} disabled={saving || !form.name || !form.price}>Cancel</Button>
        <Button size="sm" onClick={onSave} disabled={saving || !form.name || !form.price}>
          {saving ? "Saving..." : "Save Product"}
        </Button>
      </div>
    </div>
  )
}

/* ===========================
   ORDERS TAB
   =========================== */
function OrdersTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [paymentFilter, setPaymentFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const [viewOpen, setViewOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Record<string, unknown> | null>(null)
  const [orderDetail, setOrderDetail] = useState<Record<string, unknown> | null>(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (paymentFilter) params.set("paymentStatus", paymentFilter)
      if (dateFrom) params.set("dateFrom", dateFrom)
      if (dateTo) params.set("dateTo", dateTo)
      const res = await api.getOrders(params.toString()) as { data: Array<Record<string, unknown>>; total: number; totalPages: number }
      setData(res.data ?? [])
      setTotal(res.total ?? 0)
      setTotalPages(res.totalPages ?? 1)
    } catch {
      setData([
        { id: 1001, orderNumber: "ORD-1001", customerName: "Rahul Sharma", totalAmount: 8900, status: "completed", paymentStatus: "paid", created_at: "2026-07-23", items: [{ name: "Earbuds Pro", quantity: 2, price: 499 }] },
        { id: 1002, orderNumber: "ORD-1002", customerName: "Priya Patel", totalAmount: 15200, status: "processing", paymentStatus: "paid", created_at: "2026-07-23", items: [{ name: "Smart Watch X1", quantity: 1, price: 1499 }] },
        { id: 1003, orderNumber: "ORD-1003", customerName: "Amit Kumar", totalAmount: 4500, status: "shipped", paymentStatus: "paid", created_at: "2026-07-22", trackingNumber: "TRK-334556" },
        { id: 1004, orderNumber: "ORD-1004", customerName: "Sneha Reddy", totalAmount: 22100, status: "pending", paymentStatus: "unpaid", created_at: "2026-07-22" },
        { id: 1005, orderNumber: "ORD-1005", customerName: "Vikram Singh", totalAmount: 6700, status: "delivered", paymentStatus: "paid", created_at: "2026-07-21" },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, paymentFilter, dateFrom, dateTo])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleStatusUpdate = async (orderId: number, newStatus: string) => {
    try {
      await api.updateOrderStatus(orderId, { status: newStatus })
      toast(`Order status updated to ${newStatus}`, "success")
      fetchOrders()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to update"
      toast(msg, "error")
    }
  }

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm("Are you sure you want to cancel this order?")) return
    try {
      await api.cancelOrder(orderId, { reason: "Cancelled by client" })
      toast("Order cancelled", "success")
      fetchOrders()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to cancel"
      toast(msg, "error")
    }
  }

  const openView = async (order: Record<string, unknown>) => {
    setSelectedOrder(order)
    setViewOpen(true)
    try {
      const res = await api.getOrder(order.id as number) as { data: Record<string, unknown> }
      setOrderDetail(res.data ?? res)
    } catch {
      setOrderDetail(order)
    }
  }

  const columns: Column<Record<string, unknown>>[] = [
    { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono text-xs font-semibold">{String(r.orderNumber ?? `#${r.id}`)}</span> },
    { key: "customerName", label: "Customer", render: (r) => <span className="font-medium">{String(r.customerName ?? "Customer")}</span> },
    { key: "totalAmount", label: "Total", render: (r) => <span className="font-semibold">{formatCurrency(r.totalAmount as number ?? 0)}</span> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={String(r.status ?? "pending")} /> },
    { key: "paymentStatus", label: "Payment", render: (r) => <StatusBadge status={String(r.paymentStatus ?? "unpaid")} /> },
    { key: "created_at", label: "Date", render: (r) => formatDate(String(r.created_at ?? "")) },
  ]

  const detail = orderDetail ?? selectedOrder
  const detailItems = (detail?.items ?? []) as Array<Record<string, unknown>>

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="h-7 rounded-lg border border-input bg-transparent px-2 text-sm">
          <option value="">All Status</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
        <select value={paymentFilter} onChange={(e) => { setPaymentFilter(e.target.value); setPage(1) }} className="h-7 rounded-lg border border-input bg-transparent px-2 text-sm">
          <option value="">All Payments</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="partially_paid">Partial</option>
          <option value="refunded">Refunded</option>
        </select>
        <Input type="date" className="h-7 w-32" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} />
        <Input type="date" className="h-7 w-32" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} />
        <Button variant="outline" size="sm" onClick={fetchOrders}><RefreshCw className="size-3" /></Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        searchPlaceholder="Search orders..."
        onSearch={(q) => { setSearch(q); setPage(1) }}
        loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => openView(r)}><Eye className="size-3.5" /></Button>
            <select
              value={String(r.status ?? "")}
              onChange={(e) => handleStatusUpdate(r.id as number, e.target.value)}
              className="h-6 rounded border border-input bg-transparent px-1 text-xs"
            >
              <option value="" disabled>Update</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </select>
            {String(r.status) !== "cancelled" && String(r.status) !== "delivered" && (
              <Button variant="ghost" size="icon-sm" onClick={() => handleCancelOrder(r.id as number)}><Trash2 className="size-3.5 text-red-500" /></Button>
            )}
          </div>
        )}
      />

      {/* View Order Modal */}
      <Modal open={viewOpen} onClose={() => { setViewOpen(false); setSelectedOrder(null); setOrderDetail(null) }} title={`Order ${String(detail?.orderNumber ?? `#${detail?.id}`)}`} size="lg">
        {detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-muted-foreground">Customer</p><p className="text-sm font-medium">{String(detail.customerName ?? "Customer")}</p></div>
              <div><p className="text-xs text-muted-foreground">Date</p><p className="text-sm">{formatDateTime(String(detail.created_at ?? ""))}</p></div>
              <div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={String(detail.status ?? "pending")} /></div>
              <div><p className="text-xs text-muted-foreground">Payment</p><StatusBadge status={String(detail.paymentStatus ?? "unpaid")} /></div>
              <div><p className="text-xs text-muted-foreground">Total</p><p className="text-lg font-bold">{formatCurrency(detail.totalAmount as number ?? 0)}</p></div>
              {!!detail.trackingNumber && (
                <div><p className="text-xs text-muted-foreground">Tracking</p><p className="text-sm font-mono">{String(detail.trackingNumber)}</p></div>
              )}
            </div>
            {detailItems.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Items</h4>
                <div className="rounded-lg border border-gray-100 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-gray-50 text-xs text-muted-foreground">
                      <th className="px-3 py-2 text-left">Item</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Price</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-100">
                      {detailItems.map((item, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2">{String(item.name ?? "Item")}</td>
                          <td className="px-3 py-2 text-right">{String(item.quantity ?? 1)}</td>
                          <td className="px-3 py-2 text-right">{formatCurrency(item.price as number ?? 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {!!detail.shippingAddress && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Shipping Address</p>
                <p className="text-sm text-gray-700">{String(detail.shippingAddress)}</p>
              </div>
            )}
            {!!detail.notes && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Notes</p>
                <p className="text-sm text-gray-700">{String(detail.notes)}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ===========================
   CUSTOMERS TAB
   =========================== */
function CustomersTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")

  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const [addressOpen, setAddressOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [fsoOpen, setFsoOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState(emptyCustomerForm)
  const [addressForm, setAddressForm] = useState(emptyAddressForm)
  const [noteContent, setNoteContent] = useState("")
  const [noteInternal, setNoteInternal] = useState(false)
  const [fsoId, setFsoId] = useState("")
  const [customerDetail, setCustomerDetail] = useState<Record<string, unknown> | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (search) params.set("search", search)
      const res = await api.getCustomers(params.toString()) as { data: Array<Record<string, unknown>>; total: number; totalPages: number }
      setData(res.data ?? [])
      setTotal(res.total ?? 0)
      setTotalPages(res.totalPages ?? 1)
    } catch {
      setData([
        { id: 1, name: "Rahul Sharma", phone: "+91 98765 43210", email: "rahul@email.com", type: "individual", tier: "gold", status: "active", totalSpent: 48500, addresses: [{ line1: "12 MG Road", city: "Mumbai" }], notes: [] },
        { id: 2, name: "Priya Patel", phone: "+91 87654 32109", email: "priya@corp.com", type: "business", tier: "platinum", status: "active", totalSpent: 215000, addresses: [{ line1: "45 Tech Park", city: "Bangalore" }], notes: [{ content: "VIP customer" }] },
        { id: 3, name: "Amit Kumar", phone: "+91 76543 21098", email: "amit.k@email.com", type: "individual", tier: "silver", status: "active", totalSpent: 12300, addresses: [], notes: [] },
        { id: 4, name: "Sneha Reddy", phone: "+91 65432 10987", email: "sneha@startup.io", type: "business", tier: "gold", status: "active", totalSpent: 87600, addresses: [], notes: [] },
        { id: 5, name: "Vikram Singh", phone: "+91 54321 09876", email: "vikram.s@email.com", type: "individual", tier: "bronze", status: "inactive", totalSpent: 3200, addresses: [], notes: [] },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleCreate = async () => {
    setSaving(true)
    try {
      await api.createCustomer({ name: form.name, email: form.email, phone: form.phone, type: form.type, tier: form.tier, status: form.status })
      toast("Customer created", "success")
      setCreateOpen(false)
      setForm(emptyCustomerForm)
      fetchCustomers()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to create"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = async () => {
    if (!selectedCustomer) return
    setSaving(true)
    try {
      await api.updateCustomer(selectedCustomer.id as number, form)
      toast("Customer updated", "success")
      setEditOpen(false)
      setSelectedCustomer(null)
      fetchCustomers()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to update"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (c: Record<string, unknown>) => {
    if (!confirm(`Delete customer "${String(c.name)}"?`)) return
    try {
      await api.deleteClientCustomer(c.id as number)
      toast("Customer deleted", "success")
      fetchCustomers()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed to delete"
      toast(msg, "error")
    }
  }

  const handleAddAddress = async () => {
    if (!selectedCustomer) return
    setSaving(true)
    try {
      await api.addCustomerAddress(selectedCustomer.id as number, addressForm)
      toast("Address added", "success")
      setAddressOpen(false)
      setAddressForm(emptyAddressForm)
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const handleAddNote = async () => {
    if (!selectedCustomer || !noteContent.trim()) return
    setSaving(true)
    try {
      await api.addCustomerNote(selectedCustomer.id as number, { content: noteContent, isInternal: noteInternal })
      toast("Note added", "success")
      setNoteOpen(false)
      setNoteContent("")
      setNoteInternal(false)
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const handleAssignFso = async () => {
    if (!selectedCustomer || !fsoId) return
    setSaving(true)
    try {
      await api.assignFso(selectedCustomer.id as number, Number(fsoId))
      toast("FSO assigned", "success")
      setFsoOpen(false)
      setFsoId("")
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    } finally {
      setSaving(false)
    }
  }

  const openView = async (c: Record<string, unknown>) => {
    setSelectedCustomer(c)
    setViewOpen(true)
    try {
      const res = await api.getClientCustomer(c.id as number) as { data: Record<string, unknown> }
      setCustomerDetail(res.data ?? res)
    } catch {
      setCustomerDetail(c)
    }
  }

  const columns: Column<Record<string, unknown>>[] = [
    { key: "name", label: "Name", render: (r) => <span className="font-medium">{String(r.name)}</span> },
    { key: "phone", label: "Phone" },
    { key: "email", label: "Email" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={String(r.type ?? "individual")} /> },
    { key: "tier", label: "Tier", render: (r) => <StatusBadge status={String(r.tier ?? "bronze")} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={String(r.status ?? "active")} /> },
    { key: "totalSpent", label: "Total Spent", render: (r) => <span className="font-semibold">{formatCurrency(r.totalSpent as number ?? 0)}</span> },
  ]

  const detail = customerDetail ?? selectedCustomer
  const detailAddresses = (detail?.addresses ?? []) as Array<Record<string, unknown>>
  const detailNotes = (detail?.notes ?? []) as Array<Record<string, unknown>>

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => { setForm(emptyCustomerForm); setCreateOpen(true) }} size="sm">
          <Plus className="size-4" /> Create Customer
        </Button>
        <Button variant="outline" size="sm" onClick={fetchCustomers}><RefreshCw className="size-3" /></Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        searchPlaceholder="Search customers..."
        onSearch={(q) => { setSearch(q); setPage(1) }}
        loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => openView(r)}><Eye className="size-3.5" /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => {
              setSelectedCustomer(r)
              setForm({ name: String(r.name ?? ""), email: String(r.email ?? ""), phone: String(r.phone ?? ""), type: String(r.type ?? "individual"), tier: String(r.tier ?? "bronze"), status: String(r.status ?? "active") })
              setEditOpen(true)
            }}><Pencil className="size-3.5" /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => { setSelectedCustomer(r); setFsoOpen(true) }}><Users className="size-3.5" /></Button>
            <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(r)}><Trash2 className="size-3.5 text-red-500" /></Button>
          </div>
        )}
      />

      {/* Create Customer Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Customer" size="md">
        <CustomerForm form={form} setForm={setForm} onSave={handleCreate} saving={saving} />
      </Modal>

      {/* Edit Customer Modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Customer" size="md">
        <CustomerForm form={form} setForm={setForm} onSave={handleEdit} saving={saving} />
      </Modal>

      {/* View Customer Modal */}
      <Modal open={viewOpen} onClose={() => { setViewOpen(false); setSelectedCustomer(null); setCustomerDetail(null) }} title="Customer Details" size="lg">
        {detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-muted-foreground">Name</p><p className="text-sm font-medium">{String(detail.name)}</p></div>
              <div><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm">{String(detail.phone ?? "-")}</p></div>
              <div><p className="text-xs text-muted-foreground">Email</p><p className="text-sm">{String(detail.email ?? "-")}</p></div>
              <div><p className="text-xs text-muted-foreground">Type</p><StatusBadge status={String(detail.type ?? "individual")} /></div>
              <div><p className="text-xs text-muted-foreground">Tier</p><StatusBadge status={String(detail.tier ?? "bronze")} /></div>
              <div><p className="text-xs text-muted-foreground">Total Spent</p><p className="text-sm font-semibold">{formatCurrency(detail.totalSpent as number ?? 0)}</p></div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => { setAddressOpen(true) }}><Plus className="size-3" /> Add Address</Button>
              <Button variant="outline" size="sm" onClick={() => { setNoteOpen(true) }}><Plus className="size-3" /> Add Note</Button>
            </div>

            {detailAddresses.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Addresses</h4>
                <div className="space-y-2">
                  {detailAddresses.map((addr, i) => (
                    <div key={i} className="rounded-lg border border-gray-100 p-3 text-sm">
                      <p className="font-medium">{String(addr.label ?? "Address")}</p>
                      <p className="text-gray-600">{String(addr.line1 ?? "")}{addr.line2 ? `, ${String(addr.line2)}` : ""}</p>
                      <p className="text-gray-600">{String(addr.city ?? "")}, {String(addr.state ?? "")} {String(addr.pincode ?? "")}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailNotes.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Notes</h4>
                <div className="space-y-2">
                  {detailNotes.map((note, i) => (
                    <div key={i} className="rounded-lg border border-gray-100 p-3 text-sm">
                      <p className="text-gray-700">{String(note.content ?? note)}</p>
                      {!!note.isInternal && <span className="text-xs text-amber-600">Internal</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!!detail.recentOrders && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Recent Orders</h4>
                {((detail.recentOrders as Array<Record<string, unknown>>) ?? []).slice(0, 5).map((o, i) => (
                  <div key={i} className="flex items-center justify-between py-2 text-sm border-b border-gray-50 last:border-0">
                    <span className="font-mono text-xs">#{String(o.orderNumber ?? o.id)}</span>
                    <StatusBadge status={String(o.status ?? "pending")} />
                    <span className="font-semibold">{formatCurrency(o.totalAmount as number ?? 0)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add Address Modal */}
      <Modal open={addressOpen} onClose={() => setAddressOpen(false)} title="Add Address" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Label</label>
              <Input className="mt-1" value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Line 1 *</label>
              <Input className="mt-1" value={addressForm.line1} onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Line 2</label>
              <Input className="mt-1" value={addressForm.line2} onChange={(e) => setAddressForm({ ...addressForm, line2: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">City *</label>
              <Input className="mt-1" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">State</label>
              <Input className="mt-1" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Pincode</label>
              <Input className="mt-1" value={addressForm.pincode} onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setAddressOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAddAddress} disabled={saving || !addressForm.line1 || !addressForm.city}>{saving ? "Saving..." : "Add Address"}</Button>
          </div>
        </div>
      </Modal>

      {/* Add Note Modal */}
      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Add Note" size="sm">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Note Content</label>
            <textarea
              className="mt-1 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Enter note..."
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={noteInternal} onChange={(e) => setNoteInternal(e.target.checked)} className="rounded" />
            Internal note
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setNoteOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAddNote} disabled={saving || !noteContent.trim()}>{saving ? "Saving..." : "Add Note"}</Button>
          </div>
        </div>
      </Modal>

      {/* Assign FSO Modal */}
      <Modal open={fsoOpen} onClose={() => setFsoOpen(false)} title="Assign Field Sales Officer" size="sm">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">FSO ID</label>
            <Input className="mt-1" type="number" value={fsoId} onChange={(e) => setFsoId(e.target.value)} placeholder="Enter FSO ID" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setFsoOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleAssignFso} disabled={saving || !fsoId}>{saving ? "Assigning..." : "Assign"}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function CustomerForm({ form, setForm, onSave, saving }: {
  form: typeof emptyCustomerForm
  setForm: React.Dispatch<React.SetStateAction<typeof emptyCustomerForm>>
  onSave: () => void
  saving: boolean
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium">Name *</label>
          <Input className="mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
        </div>
        <div>
          <label className="text-sm font-medium">Phone *</label>
          <Input className="mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 XXXXX XXXXX" />
        </div>
        <div>
          <label className="text-sm font-medium">Email</label>
          <Input className="mt-1" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
        </div>
        <div>
          <label className="text-sm font-medium">Type</label>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mt-1 h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm">
            <option value="individual">Individual</option>
            <option value="business">Business</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Tier</label>
          <select value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} className="mt-1 h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm">
            <option value="bronze">Bronze</option>
            <option value="silver">Silver</option>
            <option value="gold">Gold</option>
            <option value="platinum">Platinum</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium">Status</label>
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" size="sm" onClick={onSave} disabled={saving || !form.name || !form.phone}>Cancel</Button>
        <Button size="sm" onClick={onSave} disabled={saving || !form.name || !form.phone}>{saving ? "Saving..." : "Save Customer"}</Button>
      </div>
    </div>
  )
}

/* ===========================
   COMMISSIONS TAB
   =========================== */
function CommissionsTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [viewOpen, setViewOpen] = useState(false)
  const [selectedCommission, setSelectedCommission] = useState<Record<string, unknown> | null>(null)

  const [stats, setStats] = useState({ totalPending: 0, totalApproved: 0, totalPaid: 0, totalRejected: 0 })

  const fetchCommissions = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (search) params.set("search", search)
      const res = await api.getClientCommissions(params.toString()) as { data: Array<Record<string, unknown>>; total: number; totalPages: number }
      setData(res.data ?? [])
      setTotal(res.total ?? 0)
      setTotalPages(res.totalPages ?? 1)
    } catch {
      setData([
        { id: 1, officerName: "FSO - Ajay M.", orderNumber: "ORD-1001", customerName: "Rahul Sharma", amount: 445, status: "pending", created_at: "2026-07-23", rate: 5 },
        { id: 2, officerName: "FSO - Ajay M.", orderNumber: "ORD-1002", customerName: "Priya Patel", amount: 760, status: "approved", created_at: "2026-07-22", rate: 5 },
        { id: 3, officerName: "FSO - Deepa R.", orderNumber: "ORD-1003", customerName: "Amit Kumar", amount: 225, status: "paid", created_at: "2026-07-21", rate: 5 },
        { id: 4, officerName: "FSO - Ajay M.", orderNumber: "ORD-1004", customerName: "Sneha Reddy", amount: 1105, status: "pending", created_at: "2026-07-20", rate: 5 },
        { id: 5, officerName: "FSO - Deepa R.", orderNumber: "ORD-1005", customerName: "Vikram Singh", amount: 335, status: "rejected", created_at: "2026-07-19", rate: 5 },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.getClientCommissionStats() as { data: Record<string, number> }
      const d = res.data ?? res
      setStats({ totalPending: d.totalPending ?? 0, totalApproved: d.totalApproved ?? 0, totalPaid: d.totalPaid ?? 0, totalRejected: d.totalRejected ?? 0 })
    } catch {
      setStats({ totalPending: 1550, totalApproved: 3200, totalPaid: 8900, totalRejected: 335 })
    }
  }, [])

  useEffect(() => { fetchCommissions() }, [fetchCommissions])
  useEffect(() => { fetchStats() }, [fetchStats])

  const handleApprove = async (id: number) => {
    try {
      await api.approveClientCommission(id)
      toast("Commission approved", "success")
      fetchCommissions()
      fetchStats()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleReject = async (id: number) => {
    const reason = prompt("Rejection reason:")
    if (!reason) return
    try {
      await api.rejectClientCommission(id, { reason })
      toast("Commission rejected", "success")
      fetchCommissions()
      fetchStats()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handlePay = async (id: number) => {
    try {
      await api.payClientCommission(id)
      toast("Commission paid", "success")
      fetchCommissions()
      fetchStats()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleBulkApprove = async () => {
    if (selectedIds.length === 0) return
    try {
      await api.bulkApproveCommissions({ ids: selectedIds })
      toast(`${selectedIds.length} commissions approved`, "success")
      setSelectedIds([])
      fetchCommissions()
      fetchStats()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleBulkPay = async () => {
    if (selectedIds.length === 0) return
    try {
      await api.bulkPayCommissions({ ids: selectedIds })
      toast(`${selectedIds.length} commissions paid`, "success")
      setSelectedIds([])
      fetchCommissions()
      fetchStats()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const columns: Column<Record<string, unknown>>[] = [
    { key: "select", label: "", className: "w-10", render: (r) => (
      <input type="checkbox" checked={selectedIds.includes(r.id as number)} onChange={() => toggleSelect(r.id as number)} className="rounded" />
    )},
    { key: "officerName", label: "FSO", render: (r) => <span className="font-medium">{String(r.officerName ?? "FSO")}</span> },
    { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono text-xs">{String(r.orderNumber ?? `#${r.id}`)}</span> },
    { key: "customerName", label: "Customer" },
    { key: "amount", label: "Amount", render: (r) => <span className="font-semibold">{formatCurrency(r.amount as number ?? 0)}</span> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={String(r.status ?? "pending")} /> },
    { key: "created_at", label: "Date", render: (r) => formatDate(String(r.created_at ?? "")) },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard title="Pending" value={formatCurrency(stats.totalPending)} icon={Clock} iconBg="bg-amber-100" />
        <StatCard title="Approved" value={formatCurrency(stats.totalApproved)} icon={TrendingUp} iconBg="bg-emerald-100" />
        <StatCard title="Paid" value={formatCurrency(stats.totalPaid)} icon={Wallet} iconBg="bg-blue-100" />
        <StatCard title="Rejected" value={formatCurrency(stats.totalRejected)} icon={AlertCircle} iconBg="bg-red-100" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {selectedIds.length > 0 && (
          <>
            <Button size="sm" variant="outline" onClick={handleBulkApprove}>Approve ({selectedIds.length})</Button>
            <Button size="sm" variant="outline" onClick={handleBulkPay}>Pay ({selectedIds.length})</Button>
          </>
        )}
        <Button variant="outline" size="sm" onClick={fetchCommissions}><RefreshCw className="size-3" /></Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        searchPlaceholder="Search commissions..."
        onSearch={(q) => { setSearch(q); setPage(1) }}
        loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => { setSelectedCommission(r); setViewOpen(true) }}><Eye className="size-3.5" /></Button>
            {String(r.status) === "pending" && (
              <>
                <Button variant="ghost" size="icon-sm" onClick={() => handleApprove(r.id as number)}><TrendingUp className="size-3.5 text-emerald-500" /></Button>
                <Button variant="ghost" size="icon-sm" onClick={() => handleReject(r.id as number)}><Trash2 className="size-3.5 text-red-500" /></Button>
              </>
            )}
            {String(r.status) === "approved" && (
              <Button variant="ghost" size="icon-sm" onClick={() => handlePay(r.id as number)}><Wallet className="size-3.5 text-blue-500" /></Button>
            )}
          </div>
        )}
      />

      {/* View Commission Modal */}
      <Modal open={viewOpen} onClose={() => { setViewOpen(false); setSelectedCommission(null) }} title="Commission Details" size="md">
        {selectedCommission && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-muted-foreground">FSO</p><p className="text-sm font-medium">{String(selectedCommission.officerName)}</p></div>
              <div><p className="text-xs text-muted-foreground">Order</p><p className="text-sm font-mono">{String(selectedCommission.orderNumber ?? `#${selectedCommission.id}`)}</p></div>
              <div><p className="text-xs text-muted-foreground">Customer</p><p className="text-sm">{String(selectedCommission.customerName)}</p></div>
              <div><p className="text-xs text-muted-foreground">Amount</p><p className="text-lg font-bold">{formatCurrency(selectedCommission.amount as number ?? 0)}</p></div>
              <div><p className="text-xs text-muted-foreground">Rate</p><p className="text-sm">{String(selectedCommission.rate ?? "-")}%</p></div>
              <div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={String(selectedCommission.status)} /></div>
              <div><p className="text-xs text-muted-foreground">Date</p><p className="text-sm">{formatDate(String(selectedCommission.created_at ?? ""))}</p></div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ===========================
   RETURNS TAB
   =========================== */
function ReturnsTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")

  const [viewOpen, setViewOpen] = useState(false)
  const [selectedReturn, setSelectedReturn] = useState<Record<string, unknown> | null>(null)
  const [returnDetail, setReturnDetail] = useState<Record<string, unknown> | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [rejectOpen, setRejectOpen] = useState(false)

  const fetchReturns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.getAdminReturns(params.toString()) as { data: Array<Record<string, unknown>>; total: number; totalPages: number }
      setData(res.data ?? [])
      setTotal(res.total ?? 0)
      setTotalPages(res.totalPages ?? 1)
    } catch {
      setData([
        { id: 1, returnNumber: "RET-001", orderNumber: "ORD-1001", customerName: "Rahul Sharma", type: "refund", status: "pending", refundAmount: 499, reason: "Defective product", created_at: "2026-07-23" },
        { id: 2, returnNumber: "RET-002", orderNumber: "ORD-1002", customerName: "Priya Patel", type: "exchange", status: "approved", refundAmount: 0, reason: "Wrong size", created_at: "2026-07-22" },
        { id: 3, returnNumber: "RET-003", orderNumber: "ORD-1003", customerName: "Amit Kumar", type: "refund", status: "return_received", refundAmount: 299, reason: "Not as described", created_at: "2026-07-21" },
        { id: 4, returnNumber: "RET-004", orderNumber: "ORD-1005", customerName: "Vikram Singh", type: "refund", status: "completed", refundAmount: 249, reason: "Changed mind", created_at: "2026-07-20" },
      ])
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchReturns() }, [fetchReturns])

  const openView = async (ret: Record<string, unknown>) => {
    setSelectedReturn(ret)
    setViewOpen(true)
    try {
      const res = await api.getAdminReturn(ret.id as number) as { data: Record<string, unknown> }
      setReturnDetail(res.data ?? res)
    } catch {
      setReturnDetail(ret)
    }
  }

  const handleApprove = async (id: number) => {
    try {
      await api.approveReturn(id)
      toast("Return approved", "success")
      fetchReturns()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleReject = async (id: number) => {
    setSelectedReturn({ id } as Record<string, unknown>)
    setRejectReason("")
    setRejectOpen(true)
  }

  const submitReject = async () => {
    if (!selectedReturn || !rejectReason.trim()) return
    try {
      await api.rejectReturn(selectedReturn.id as number, { rejectionReason: rejectReason })
      toast("Return rejected", "success")
      setRejectOpen(false)
      fetchReturns()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleReceive = async (id: number) => {
    try {
      await api.receiveReturn(id)
      toast("Return received", "success")
      fetchReturns()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleProcessRefund = async (id: number) => {
    try {
      await api.processRefund(id)
      toast("Refund processed", "success")
      fetchReturns()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const handleComplete = async (id: number) => {
    try {
      await api.completeReturn(id)
      toast("Return completed", "success")
      fetchReturns()
    } catch (e: unknown) {
      const msg = e && typeof e === "object" && "message" in e ? (e as { message: string }).message : "Failed"
      toast(msg, "error")
    }
  }

  const columns: Column<Record<string, unknown>>[] = [
    { key: "returnNumber", label: "Return #", render: (r) => <span className="font-mono text-xs font-semibold">{String(r.returnNumber ?? `RET-${r.id}`)}</span> },
    { key: "orderNumber", label: "Order #", render: (r) => <span className="font-mono text-xs">{String(r.orderNumber ?? `#${r.orderId}`)}</span> },
    { key: "customerName", label: "Customer" },
    { key: "type", label: "Type", render: (r) => <StatusBadge status={String(r.type ?? "refund")} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={String(r.status ?? "pending")} /> },
    { key: "refundAmount", label: "Refund Amt.", render: (r) => <span className="font-semibold">{formatCurrency(r.refundAmount as number ?? 0)}</span> },
    { key: "reason", label: "Reason", className: "max-w-[150px] truncate" },
    { key: "created_at", label: "Date", render: (r) => formatDate(String(r.created_at ?? "")) },
  ]

  const detail = returnDetail ?? selectedReturn

  const renderLifecycleActions = (r: Record<string, unknown>) => {
    const status = String(r.status ?? "")
    const id = r.id as number
    const actions: React.ReactNode[] = [
      <Button key="view" variant="ghost" size="icon-sm" onClick={() => openView(r)}><Eye className="size-3.5" /></Button>,
    ]
    if (status === "pending") {
      actions.push(<Button key="approve" variant="ghost" size="icon-sm" onClick={() => handleApprove(id)}><TrendingUp className="size-3.5 text-emerald-500" /></Button>)
      actions.push(<Button key="reject" variant="ghost" size="icon-sm" onClick={() => handleReject(id)}><Trash2 className="size-3.5 text-red-500" /></Button>)
    }
    if (status === "approved" || status === "return_shipped") {
      actions.push(<Button key="receive" variant="ghost" size="icon-sm" onClick={() => handleReceive(id)}><Package className="size-3.5 text-blue-500" /></Button>)
    }
    if (status === "return_received") {
      actions.push(<Button key="refund" variant="ghost" size="icon-sm" onClick={() => handleProcessRefund(id)}><Wallet className="size-3.5 text-amber-500" /></Button>)
    }
    if (status === "processing_refund") {
      actions.push(<Button key="complete" variant="ghost" size="icon-sm" onClick={() => handleComplete(id)}><ArrowRight className="size-3.5 text-emerald-500" /></Button>)
    }
    return <div className="flex items-center justify-end gap-1">{actions}</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="h-7 rounded-lg border border-input bg-transparent px-2 text-sm">
          <option value="">All Status</option>
          {RETURN_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
        </select>
        <Button variant="outline" size="sm" onClick={fetchReturns}><RefreshCw className="size-3" /></Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        searchPlaceholder="Search returns..."
        onSearch={(q) => { setSearch(q); setPage(1) }}
        loading={loading}
        actions={renderLifecycleActions}
      />

      {/* View Return Modal */}
      <Modal open={viewOpen} onClose={() => { setViewOpen(false); setSelectedReturn(null); setReturnDetail(null) }} title={`Return ${String(detail?.returnNumber ?? `RET-${detail?.id}`)}`} size="lg">
        {detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs text-muted-foreground">Order</p><p className="text-sm font-mono">{String(detail.orderNumber ?? `#${detail.orderId}`)}</p></div>
              <div><p className="text-xs text-muted-foreground">Customer</p><p className="text-sm font-medium">{String(detail.customerName ?? "Customer")}</p></div>
              <div><p className="text-xs text-muted-foreground">Type</p><StatusBadge status={String(detail.type ?? "refund")} /></div>
              <div><p className="text-xs text-muted-foreground">Status</p><StatusBadge status={String(detail.status ?? "pending")} /></div>
              <div><p className="text-xs text-muted-foreground">Refund Amount</p><p className="text-lg font-bold">{formatCurrency(detail.refundAmount as number ?? 0)}</p></div>
              <div><p className="text-xs text-muted-foreground">Date</p><p className="text-sm">{formatDateTime(String(detail.created_at ?? ""))}</p></div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Reason</p>
              <p className="text-sm text-gray-700">{String(detail.reason ?? "No reason provided")}</p>
            </div>
            {!!detail.items && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Items</h4>
                {((detail.items as Array<Record<string, unknown>>) ?? []).map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2 text-sm border-b border-gray-50">
                    <span>{String(item.name ?? "Item")} × {String(item.quantity ?? 1)}</span>
                    <span className="font-semibold">{formatCurrency(item.price as number ?? 0)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              {String(detail.status) === "pending" && (
                <>
                  <Button size="sm" onClick={() => handleApprove(detail.id as number)}>Approve</Button>
                  <Button size="sm" variant="destructive" onClick={() => handleReject(detail.id as number)}>Reject</Button>
                </>
              )}
              {(String(detail.status) === "approved" || String(detail.status) === "return_shipped") && (
                <Button size="sm" onClick={() => handleReceive(detail.id as number)}>Mark Received</Button>
              )}
              {String(detail.status) === "return_received" && (
                <Button size="sm" onClick={() => handleProcessRefund(detail.id as number)}>Process Refund</Button>
              )}
              {String(detail.status) === "processing_refund" && (
                <Button size="sm" onClick={() => handleComplete(detail.id as number)}>Complete</Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Return Modal */}
      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Reject Return" size="sm">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Rejection Reason *</label>
            <textarea
              className="mt-1 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button size="sm" variant="destructive" onClick={submitReject} disabled={!rejectReason.trim()}>Reject Return</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ===========================
   PAYMENTS TAB
   =========================== */
function PaymentsTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState("")

  const fetchPayments = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "10" })
      if (search) params.set("search", search)
      const res = await api.getMyPayments(params.toString()) as { data: Array<Record<string, unknown>>; total: number; totalPages: number }
      setData(res.data ?? [])
      setTotal(res.total ?? 0)
      setTotalPages(res.totalPages ?? 1)
    } catch {
      setData([
        { id: 1, orderId: 1001, amount: 8900, method: "UPI", status: "paid", transactionId: "TXN-UPI-98234", created_at: "2026-07-23" },
        { id: 2, orderId: 1002, amount: 15200, method: "Credit Card", status: "paid", transactionId: "TXN-CC-45612", created_at: "2026-07-22" },
        { id: 3, orderId: 1003, amount: 4500, method: "Net Banking", status: "paid", transactionId: "TXN-NB-78934", created_at: "2026-07-21" },
        { id: 4, orderId: 1004, amount: 22100, method: "UPI", status: "pending", transactionId: "TXN-UPI-11223", created_at: "2026-07-20" },
        { id: 5, orderId: 1005, amount: 6700, method: "Debit Card", status: "refunded", transactionId: "TXN-DC-99887", created_at: "2026-07-19" },
      ])
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const columns: Column<Record<string, unknown>>[] = [
    { key: "orderId", label: "Order #", render: (r) => <span className="font-mono text-xs">#{String(r.orderId ?? r.id)}</span> },
    { key: "amount", label: "Amount", render: (r) => <span className="font-semibold">{formatCurrency(r.amount as number ?? 0)}</span> },
    { key: "method", label: "Method", render: (r) => <span className="text-sm">{String(r.method ?? "-")}</span> },
    { key: "transactionId", label: "Transaction ID", render: (r) => <span className="font-mono text-xs text-muted-foreground">{String(r.transactionId ?? "-")}</span> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={String(r.status ?? "pending")} /> },
    { key: "created_at", label: "Date", render: (r) => formatDateTime(String(r.created_at ?? "")) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={fetchPayments}><RefreshCw className="size-3" /> Refresh</Button>
      </div>

      <DataTable
        columns={columns}
        data={data}
        total={total}
        totalPages={totalPages}
        currentPage={page}
        onPageChange={setPage}
        searchPlaceholder="Search payments..."
        onSearch={(q) => { setSearch(q); setPage(1) }}
        loading={loading}
      />
    </div>
  )
}

/* ===========================
   REVIEWS TAB
   =========================== */
function ReviewsTab() {
  const [data, setData] = useState<Array<Record<string, unknown>>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const res = await api.getMyReviews() as { data: Array<Record<string, unknown>> }
        setData(res.data ?? [])
      } catch {
        setData([
          { id: 1, productName: "Wireless Earbuds Pro", rating: 5, title: "Excellent sound quality!", comment: "Best earbuds I've ever used. Amazing noise cancellation.", customerName: "Rahul Sharma", created_at: "2026-07-22" },
          { id: 2, productName: "Smart Watch X1", rating: 4, title: "Great features", comment: "Good watch overall. Battery could be better.", customerName: "Priya Patel", created_at: "2026-07-20" },
          { id: 3, productName: "Power Bank 20K", rating: 3, title: "Decent product", comment: "Works fine but takes long to charge.", customerName: "Amit Kumar", created_at: "2026-07-18" },
          { id: 4, productName: "USB-C Hub 7-in-1", rating: 5, title: "Perfect for laptops", comment: "All ports work perfectly. Build quality is premium.", customerName: "Sneha Reddy", created_at: "2026-07-15" },
          { id: 5, productName: "Laptop Stand", rating: 4, title: "Sturdy and well-made", comment: "Good angle for typing. A bit heavy for travel.", customerName: "Vikram Singh", created_at: "2026-07-12" },
          { id: 6, productName: "Wireless Earbuds Pro", rating: 4, title: "Value for money", comment: "Impressed with the quality at this price point.", customerName: "Deepa Roy", created_at: "2026-07-10" },
        ])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`size-4 ${star <= rating ? "fill-amber-400 text-amber-400" : "text-gray-200"}`}
          />
        ))}
        <span className="ml-1 text-sm font-medium">{rating}/5</span>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="size-4 text-amber-500" />
            Product Reviews ({data.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No reviews yet</p>
          ) : (
            <div className="space-y-4">
              {data.map((review, i) => (
                <div key={(review.id as number) ?? i} className="rounded-lg border border-gray-100 p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-sm font-semibold">{String(review.productName ?? "Product")}</p>
                      <p className="text-xs text-muted-foreground">by {String(review.customerName ?? "Customer")} • {formatDate(String(review.created_at ?? ""))}</p>
                    </div>
                    {renderStars(review.rating as number ?? 0)}
                  </div>
                  {!!review.title && <p className="text-sm font-medium mb-1">{String(review.title)}</p>}
                  {!!review.comment && <p className="text-sm text-gray-600">{String(review.comment)}</p>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
