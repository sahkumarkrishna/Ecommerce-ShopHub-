import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Pencil, Trash2, Search, Truck } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface FSOData {
  id: number
  name: string
  email: string
  phone?: string
  role: string
  isActive?: boolean
  employeeId?: string
  department?: string
  created_at?: string
}

const FALLBACK: FSOData[] = [
  { id: 2, name: "Priya Singh", email: "priya@global.com", phone: "+91 9876543211", role: "field_sales_officer", isActive: true, employeeId: "FSO-001", created_at: "2026-02-20" },
  { id: 6, name: "Amit Verma", email: "amit.verma@sales.com", phone: "+91 9876543215", role: "field_sales_officer", isActive: true, employeeId: "FSO-002", created_at: "2026-03-15" },
  { id: 7, name: "Sanjay Rao", email: "sanjay@sales.com", phone: "+91 9876543216", role: "field_sales_officer", isActive: true, employeeId: "FSO-003", created_at: "2026-05-01" },
]

export default function FSOsPage() {
  const [fsos, setFSOs] = useState<FSOData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [viewFSO, setViewFSO] = useState<FSOData | null>(null)
  const [editFSO, setEditFSO] = useState<FSOData | null>(null)
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", employeeId: "", department: "" })

  const fetchFSOs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20", role: "field_sales_officer" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: FSOData[]; total: number; totalPages: number }>(`/admin/users?${params.toString()}`)
      setFSOs(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setFSOs(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchFSOs() }, [fetchFSOs])

  const handleCreate = async () => {
    try {
      await api.post("/admin/users", { ...form, role: "field_sales_officer" })
      toast("FSO created successfully", "success")
      setShowCreate(false)
      setForm({ name: "", email: "", password: "", phone: "", employeeId: "", department: "" })
      fetchFSOs()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create FSO", "error")
    }
  }

  const handleEdit = async () => {
    if (!editFSO) return
    try {
      await api.put(`/admin/users/${editFSO.id}`, { name: editFSO.name, email: editFSO.email, phone: editFSO.phone, department: editFSO.department, employeeId: editFSO.employeeId })
      toast("FSO updated", "success")
      setEditFSO(null)
      fetchFSOs()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update FSO", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this FSO?")) return
    try {
      await api.delete(`/admin/users/${id}`)
      toast("FSO deleted", "success")
      fetchFSOs()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete FSO", "error")
    }
  }

  const columns: Column<FSOData>[] = [
    { key: "name", label: "Field Officer", render: (f) => (
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-600">
          <Truck className="size-3.5" />
        </div>
        <div>
          <p className="font-medium">{f.name}</p>
          <p className="text-xs text-muted-foreground">{f.employeeId || "No ID"}</p>
        </div>
      </div>
    )},
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "department", label: "Department", render: (f) => f.department || "-" },
    { key: "isActive", label: "Status", render: (f) => <StatusBadge status={f.isActive ? "active" : "inactive"} /> },
    { key: "created_at", label: "Joined", render: (f) => formatDate(f.created_at || "") },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Field Sales Officers</h1>
        <p className="text-sm text-muted-foreground">Manage your field sales team</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search FSOs..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

      </div>

      <DataTable columns={columns} data={fsos} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(f) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewFSO(f as unknown as FSOData)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => setEditFSO(f as unknown as FSOData)}><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((f as unknown as FSOData).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add New FSO">
        <div className="space-y-4">
          <div><label className={LABEL}>Name *</label><Input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className={LABEL}>Email *</label><Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className={LABEL}>Password *</label><Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={LABEL}>Phone</label><Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className={LABEL}>Employee ID</label><Input placeholder="e.g. FSO-004" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} /></div>
          </div>
          <div><label className={LABEL}>Department</label><Input placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create FSO</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewFSO} onClose={() => setViewFSO(null)} title="FSO Details">
        {viewFSO && (
          <div className="space-y-3">
            {[["Name", viewFSO.name], ["Email", viewFSO.email], ["Phone", viewFSO.phone || "-"], ["Employee ID", viewFSO.employeeId || "-"], ["Department", viewFSO.department || "-"], ["Status", viewFSO.isActive ? "Active" : "Inactive"], ["Joined", formatDate(viewFSO.created_at || "")]].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!editFSO} onClose={() => setEditFSO(null)} title="Edit FSO">
        {editFSO && (
          <div className="space-y-4">
            <div><label className={LABEL}>Name</label><Input value={editFSO.name} onChange={(e) => setEditFSO({ ...editFSO, name: e.target.value })} /></div>
            <div><label className={LABEL}>Email</label><Input value={editFSO.email} onChange={(e) => setEditFSO({ ...editFSO, email: e.target.value })} /></div>
            <div><label className={LABEL}>Phone</label><Input value={editFSO.phone || ""} onChange={(e) => setEditFSO({ ...editFSO, phone: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={LABEL}>Employee ID</label><Input value={editFSO.employeeId || ""} onChange={(e) => setEditFSO({ ...editFSO, employeeId: e.target.value })} /></div>
              <div><label className={LABEL}>Department</label><Input value={editFSO.department || ""} onChange={(e) => setEditFSO({ ...editFSO, department: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditFSO(null)}>Cancel</Button>
              <Button onClick={handleEdit}>Save Changes</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
