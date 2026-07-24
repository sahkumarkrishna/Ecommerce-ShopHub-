import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Pencil, Trash2, Search, Briefcase } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ClientData {
  id: number
  name: string
  email: string
  phone?: string
  role: string
  isActive?: boolean
  commissionRate?: number
  company?: string
  department?: string
  created_at?: string
}

const FALLBACK: ClientData[] = [
  { id: 1, name: "Rajesh Kumar", email: "rajesh@techsolutions.com", phone: "+91 9876543210", role: "client", isActive: true, commissionRate: 5, company: "Tech Solutions", created_at: "2026-01-15" },
  { id: 3, name: "Amit Patel", email: "amit@retail.com", phone: "+91 9876543212", role: "client", isActive: true, commissionRate: 3, company: "Retail World", created_at: "2026-03-10" },
  { id: 5, name: "Vikram Mehta", email: "vikram@metro.com", phone: "+91 9876543214", role: "client", isActive: false, commissionRate: 4, company: "Metro Supplies", created_at: "2026-04-05" },
]

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [viewClient, setViewClient] = useState<ClientData | null>(null)
  const [editClient, setEditClient] = useState<ClientData | null>(null)
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", commissionRate: "5" })

  const fetchClients = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20", role: "client" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ClientData[]; total: number; totalPages: number }>(`/admin/users?${params.toString()}`)
      setClients(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setClients(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchClients() }, [fetchClients])

  const handleCreate = async () => {
    try {
      await api.post("/admin/users", { ...form, role: "client", commissionRate: Number(form.commissionRate) })
      toast("Client created successfully", "success")
      setShowCreate(false)
      setForm({ name: "", email: "", password: "", phone: "", commissionRate: "5" })
      fetchClients()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create client", "error")
    }
  }

  const handleEdit = async () => {
    if (!editClient) return
    try {
      await api.put(`/admin/users/${editClient.id}`, { name: editClient.name, email: editClient.email, phone: editClient.phone, commissionRate: editClient.commissionRate })
      toast("Client updated", "success")
      setEditClient(null)
      fetchClients()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update client", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this client?")) return
    try {
      await api.delete(`/admin/users/${id}`)
      toast("Client deleted", "success")
      fetchClients()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete client", "error")
    }
  }

  const columns: Column<ClientData>[] = [
    { key: "name", label: "Client", render: (c) => (
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-600">
          <Briefcase className="size-3.5" />
        </div>
        <div>
          <p className="font-medium">{c.name}</p>
          <p className="text-xs text-muted-foreground">{c.company || "No company"}</p>
        </div>
      </div>
    )},
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "commissionRate", label: "Rate", render: (c) => c.commissionRate ? `${c.commissionRate}%` : "-" },
    { key: "isActive", label: "Status", render: (c) => <StatusBadge status={c.isActive ? "active" : "inactive"} /> },
    { key: "created_at", label: "Joined", render: (c) => formatDate(c.created_at || "") },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Clients</h1>
        <p className="text-sm text-muted-foreground">Manage business clients and their commission rates</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search clients..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

      </div>

      <DataTable columns={columns} data={clients} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(c) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewClient(c as unknown as ClientData)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => setEditClient(c as unknown as ClientData)}><Pencil className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((c as unknown as ClientData).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add New Client">
        <div className="space-y-4">
          <div><label className={LABEL}>Name *</label><Input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className={LABEL}>Email *</label><Input type="email" placeholder="Email address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className={LABEL}>Password *</label><Input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className={LABEL}>Phone</label><Input placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className={LABEL}>Commission Rate (%)</label><Input type="number" value={form.commissionRate} onChange={(e) => setForm({ ...form, commissionRate: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create Client</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewClient} onClose={() => setViewClient(null)} title="Client Details">
        {viewClient && (
          <div className="space-y-3">
            {[["Name", viewClient.name], ["Email", viewClient.email], ["Phone", viewClient.phone || "-"], ["Company", viewClient.company || "-"], ["Commission Rate", viewClient.commissionRate ? `${viewClient.commissionRate}%` : "-"], ["Status", viewClient.isActive ? "Active" : "Inactive"], ["Joined", formatDate(viewClient.created_at || "")]].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between py-2 border-b border-gray-50"><span className="text-sm text-muted-foreground">{l}</span><span className="text-sm font-medium">{v}</span></div>
            ))}
          </div>
        )}
      </Modal>

      <Modal open={!!editClient} onClose={() => setEditClient(null)} title="Edit Client">
        {editClient && (
          <div className="space-y-4">
            <div><label className={LABEL}>Name</label><Input value={editClient.name} onChange={(e) => setEditClient({ ...editClient, name: e.target.value })} /></div>
            <div><label className={LABEL}>Email</label><Input value={editClient.email} onChange={(e) => setEditClient({ ...editClient, email: e.target.value })} /></div>
            <div><label className={LABEL}>Phone</label><Input value={editClient.phone || ""} onChange={(e) => setEditClient({ ...editClient, phone: e.target.value })} /></div>
            <div><label className={LABEL}>Commission Rate (%)</label><Input type="number" value={String(editClient.commissionRate || 0)} onChange={(e) => setEditClient({ ...editClient, commissionRate: Number(e.target.value) })} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditClient(null)}>Cancel</Button>
              <Button onClick={handleEdit}>Save Changes</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
