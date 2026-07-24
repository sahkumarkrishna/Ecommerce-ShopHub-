import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Phone, Mail } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface FSOCustomer {
  id: number
  name: string
  email: string
  phone: string
  status: string
  totalOrders?: number
  totalSpent?: number
  source?: string
  created_at: string
}

const FALLBACK: FSOCustomer[] = [
  { id: 1, name: "Rahul Sharma", email: "rahul@email.com", phone: "+919876543210", status: "active", totalOrders: 5, totalSpent: 24999, source: "field", created_at: "2026-06-15" },
  { id: 2, name: "Priya Patel", email: "priya@email.com", phone: "+919876543211", status: "active", totalOrders: 3, totalSpent: 44997, source: "field", created_at: "2026-06-20" },
  { id: 3, name: "Amit Kumar", email: "amit@email.com", phone: "+919876543212", status: "active", totalOrders: 1, totalSpent: 8499, source: "field", created_at: "2026-07-01" },
]

export default function FSOCustomersPage() {
  const [customers, setCustomers] = useState<FSOCustomer[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [viewCustomer, setViewCustomer] = useState<FSOCustomer | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "" })

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      const res = await api.get<{ data: FSOCustomer[]; total: number; totalPages: number }>(`/fso/customers/my-customers?${params.toString()}`)
      setCustomers(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setCustomers(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleCreate = async () => {
    if (!form.name || !form.phone) {
      toast("Name and phone are required", "error")
      return
    }
    try {
      await api.post("/fso/customers", form)
      toast("Customer added", "success")
      setShowCreate(false)
      setForm({ name: "", email: "", phone: "", address: "" })
      fetchCustomers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to add customer", "error")
    }
  }

  const columns: Column<FSOCustomer>[] = [
    { key: "name", label: "Name", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "phone", label: "Phone", render: (c) => <span className="text-sm text-gray-600">{c.phone}</span> },
    { key: "email", label: "Email", render: (c) => <span className="text-sm text-gray-500">{c.email || "-"}</span> },
    { key: "totalOrders", label: "Orders", render: (c) => <span className="font-semibold">{c.totalOrders || 0}</span> },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "created_at", label: "Joined", render: (c) => formatDate(c.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Customers</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} customers</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Add Customer
        </Button>
      </div>

      <div className="relative max-w-sm">
        <input className={INPUT + " pl-9"} placeholder="Search customers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
      </div>

      <DataTable columns={columns} data={customers} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => (
          <Button variant="ghost" size="icon" onClick={() => setViewCustomer(r as unknown as FSOCustomer)}><Eye className="size-4" /></Button>
        )}
      />

      {/* View customer */}
      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title="Customer Details">
        {viewCustomer && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-700">
                {viewCustomer.name.charAt(0)}
              </div>
              <div>
                <p className="text-lg font-bold">{viewCustomer.name}</p>
                <StatusBadge status={viewCustomer.status} />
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
                <p className="text-2xl font-bold">₹{(viewCustomer.totalSpent || 0).toLocaleString("en-IN")}</p>
                <p className="text-[10px] text-muted-foreground">Total Spent</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create customer */}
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
          <div>
            <label className={LABEL}>Address</label>
            <Input className={INPUT} placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <Button className="w-full" onClick={handleCreate}>Add Customer</Button>
        </div>
      </Modal>
    </div>
  )
}
