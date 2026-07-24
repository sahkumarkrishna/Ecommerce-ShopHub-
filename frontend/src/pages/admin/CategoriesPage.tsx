import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Pencil, Trash2, Search } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface CategoryData {
  id: number
  name: string
  slug: string
  description?: string
  parent_id?: number | null
  sortOrder?: number
  isActive?: boolean
  productCount?: number
  created_at: string
}

const FALLBACK: CategoryData[] = [
  { id: 1, name: "Industrial", slug: "industrial", description: "Industrial equipment and tools", sortOrder: 1, isActive: true, productCount: 45, created_at: "2026-01-01" },
  { id: 2, name: "Plumbing", slug: "plumbing", description: "Pipes, valves, and fittings", sortOrder: 2, isActive: true, productCount: 32, created_at: "2026-01-01" },
  { id: 3, name: "Safety", slug: "safety", description: "Safety equipment and gear", sortOrder: 3, isActive: true, productCount: 28, created_at: "2026-01-01" },
  { id: 4, name: "Electrical", slug: "electrical", description: "Electrical components and lighting", sortOrder: 4, isActive: true, productCount: 19, created_at: "2026-01-01" },
  { id: 5, name: "Fashion", slug: "fashion", description: "Apparel and accessories", sortOrder: 5, isActive: false, productCount: 0, created_at: "2026-03-01" },
]

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [editCategory, setEditCategory] = useState<CategoryData | null>(null)
  const [form, setForm] = useState({ name: "", description: "" })

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      const res = await api.get<{ data: CategoryData[]; total: number; totalPages: number }>(`/categories?${params.toString()}`)
      setCategories(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setCategories(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  const handleCreate = async () => {
    try {
      await api.post("/categories", form)
      toast("Category created", "success")
      setShowCreate(false)
      setForm({ name: "", description: "" })
      fetchCategories()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create", "error")
    }
  }

  const handleEdit = async () => {
    if (!editCategory) return
    try {
      await api.put(`/categories/${editCategory.id}`, { name: editCategory.name, description: editCategory.description })
      toast("Category updated", "success")
      setEditCategory(null)
      fetchCategories()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this category?")) return
    try {
      await api.delete(`/categories/${id}`)
      toast("Category deleted", "success")
      fetchCategories()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const columns: Column<CategoryData>[] = [
    { key: "name", label: "Category", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "slug", label: "Slug", render: (c) => <span className="font-mono text-xs text-muted-foreground">{c.slug}</span> },
    { key: "description", label: "Description", render: (c) => c.description || "-" },
    { key: "productCount", label: "Products", render: (c) => String(c.productCount || 0) },
    { key: "isActive", label: "Status", render: (c) => <StatusBadge status={c.isActive ? "active" : "inactive"} /> },
    { key: "created_at", label: "Created", render: (c) => formatDate(c.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">Manage product categories and hierarchy</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)}><Plus className="size-4" /> Add Category</Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
        <Input placeholder="Search categories..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
      </div>

      <DataTable columns={columns} data={categories} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(c) => {
          const cat = c as unknown as CategoryData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setEditCategory(cat)}><Pencil className="size-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(cat.id)}><Trash2 className="size-4 text-red-500" /></Button>
            </div>
          )
        }}
      />

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Category">
        <div className="space-y-4">
          <div><label className={LABEL}>Name *</label><Input placeholder="Category name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className={LABEL}>Description</label><textarea className={INPUT + " min-h-[80px] resize-y"} placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!editCategory} onClose={() => setEditCategory(null)} title="Edit Category">
        {editCategory && (
          <div className="space-y-4">
            <div><label className={LABEL}>Name</label><Input value={editCategory.name} onChange={(e) => setEditCategory({ ...editCategory, name: e.target.value })} /></div>
            <div><label className={LABEL}>Description</label><textarea className={INPUT + " min-h-[80px] resize-y"} value={editCategory.description || ""} onChange={(e) => setEditCategory({ ...editCategory, description: e.target.value })} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditCategory(null)}>Cancel</Button>
              <Button onClick={handleEdit}>Save Changes</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
