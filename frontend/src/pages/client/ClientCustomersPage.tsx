import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Phone, Mail, Trash2 } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface ClientCustomer {
  id: number
  name: string
  email: string
  phone: string
  status: string
  type?: string
  tier?: string
  totalOrders?: number
  totalSpent?: number
  source?: string
  fieldSalesOfficer?: { name: string }
  created_at: string
}

const FALLBACK: ClientCustomer[] = [
  { id: 1, name: "Rahul Sharma", email: "rahul@email.com", phone: "+919876543210", status: "active", type: "retail", tier: "gold", totalOrders: 12, totalSpent: 84999, source: "referral", created_at: "2026-05-10" },
  { id: 2, name: "Priya Patel", email: "priya@email.com", phone: "+919876543211", status: "active", type: "wholesale", tier: "platinum", totalOrders: 28, totalSpent: 349999, source: "online", created_at: "2026-04-15" },
  { id: 3, name: "Amit Kumar", email: "amit@email.com", phone: "+919876543212", status: "active", type: "retail", tier: "silver", totalOrders: 5, totalSpent: 24999, source: "walk_in", created_at: "2026-06-20" },
  { id: 4, name: "Neha Singh", email: "neha@email.com", phone: "+919876543213", status: "lead", type: "retail", tier: "bronze", totalOrders: 0, totalSpent: 0, source: "cold_call", created_at: "2026-07-10" },
]

export default function ClientCustomersPage() {
  const [customers, setCustomers] = useState<ClientCustomer[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewCustomer, setViewCustomer] = useState<ClientCustomer | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: "", phone: "", email: "", type: "retail", source: "other" })

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: ClientCustomer[]; total: number; totalPages: number }>(`/customers?${params.toString()}`)
      setCustomers(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setCustomers(FALLBACK)
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleCreate = async () => {
    if (!form.name || !form.phone) {
      toast("Name and phone are required", "error")
      return
    }
    try {
      await api.post("/customers", form)
      toast("Customer created", "success")
      setShowCreate(false)
      setForm({ name: "", phone: "", email: "", type: "retail", source: "other" })
      fetchCustomers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create customer", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this customer?")) return
    try {
      await api.delete(`/customers/${id}`)
      toast("Customer deleted", "success")
      fetchCustomers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const columns: Column<ClientCustomer>[] = [
    { key: "name", label: "Name", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "phone", label: "Phone", render: (c) => <span className="text-sm text-gray-600">{c.phone}</span> },
    { key: "email", label: "Email", render: (c) => <span className="text-sm text-gray-500">{c.email || "-"}</span> },
    { key: "totalOrders", label: "Orders", render: (c) => <span className="font-semibold">{c.totalOrders || 0}</span> },
    { key: "totalSpent", label: "Spent", render: (c) => formatCurrency(c.totalSpent || 0) },
    { key: "tier", label: "Tier", render: (c) => c.tier ? <StatusBadge status={c.tier} /> : "-" },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Customers</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} customers</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Add Customer
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input className={INPUT + " pl-9"} placeholder="Search customers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="lead">Lead</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <DataTable columns={columns} data={customers} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setViewCustomer(r as unknown as ClientCustomer)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((r as unknown as ClientCustomer).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title="Customer Details">
        {viewCustomer && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
                {viewCustomer.name.charAt(0)}
              </div>
              <div>
                <p className="text-lg font-bold">{viewCustomer.name}</p>
                <div className="flex gap-2"><StatusBadge status={viewCustomer.status} /> {viewCustomer.tier && <StatusBadge status={viewCustomer.tier} />}</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-2.5">
                <Phone className="size-4 text-gray-400" />
                <span className="text-sm">{viewCustomer.phone}</span>
              </div>
              {viewCustomer.email && (
                <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-2.5">
                  <Mail className="size-4 text-gray-400" />
                  <span className="text-sm">{viewCustomer.email}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-2xl font-bold">{viewCustomer.totalOrders || 0}</p>
                <p className="text-[10px] text-muted-foreground">Total Orders</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <p className="text-2xl font-bold">{formatCurrency(viewCustomer.totalSpent || 0)}</p>
                <p className="text-[10px] text-muted-foreground">Total Spent</p>
              </div>
            </div>
            {viewCustomer.fieldSalesOfficer && (
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-[10px] font-medium text-muted-foreground">Assigned FSO</p>
                <p className="text-sm font-semibold">{viewCustomer.fieldSalesOfficer.name}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Customer">
        <div className="space-y-3">
          <div>
            <label className={LABEL}>Name *</label>
            <Input className={INPUT} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Phone *</label>
            <Input className={INPUT} placeholder="+91 98765 43210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Email</label>
            <Input className={INPUT} type="email" placeholder="email@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Type</label>
              <select className={INPUT} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="retail">Retail</option>
                <option value="wholesale">Wholesale</option>
                <option value="distributor">Distributor</option>
                <option value="institutional">Institutional</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>Source</label>
              <select className={INPUT} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option value="walk_in">Walk-in</option>
                <option value="referral">Referral</option>
                <option value="online">Online</option>
                <option value="cold_call">Cold Call</option>
                <option value="exhibition">Exhibition</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <Button className="w-full" onClick={handleCreate}>Add Customer</Button>
        </div>
      </Modal>
    </div>
  )
}
