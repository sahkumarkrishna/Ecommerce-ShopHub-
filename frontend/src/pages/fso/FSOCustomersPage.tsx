import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, Trash2, Search } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface CustomerData {
  id: number; name: string; email: string; phone?: string; type?: string; tier?: string; status: string
  totalSpent?: number; totalOrders?: number; client?: { name: string; company_name?: string } | null
}

export default function FSOCustomersPage() {
  const [customers, setCustomers] = useState<CustomerData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [viewCustomer, setViewCustomer] = useState<CustomerData | null>(null)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (typeFilter) params.set("type", typeFilter)
      const res = await api.get<{ data: CustomerData[]; total: number; totalPages: number }>(`/fso/customers?${params.toString()}`)
      setCustomers(res.data as any); setTotal(res.total); setTotalPages(res.totalPages)
    } catch { setCustomers([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, search, statusFilter, typeFilter])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this customer?")) return
    try { await api.delete(`/fso/customers/${id}`); toast("Customer deleted", "success"); fetchCustomers() }
    catch (e: unknown) { toast(e instanceof Error ? e.message : "Failed", "error") }
  }

  const columns: Column<CustomerData>[] = [
    { key: "name", label: "Customer", render: (c) => (<div className="flex items-center gap-2"><div className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">{c.name?.charAt(0).toUpperCase()}</div><span className="font-medium">{c.name}</span></div>) },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "type", label: "Type", render: (c) => c.type ? <StatusBadge status={c.type} /> : "-" },
    { key: "tier", label: "Tier", render: (c) => c.tier ? <StatusBadge status={c.tier} /> : "-" },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "totalSpent", label: "Spent", render: (c) => <span className="font-semibold">{formatCurrency(c.totalSpent || 0)}</span> },
  ]

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold tracking-tight">Customers</h1><p className="text-sm text-muted-foreground">Manage your assigned customers</p></div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input placeholder="Search customers..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} /></div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}><option value="">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="blocked">Blocked</option></select>
        <select className={INPUT + " w-auto"} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}><option value="">All Types</option><option value="retail">Retail</option><option value="wholesale">Wholesale</option><option value="distributor">Distributor</option><option value="institutional">Institutional</option></select>
      </div>
      <DataTable columns={columns} data={customers} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(c) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewCustomer(c as unknown as CustomerData)}><Eye className="size-4" /></Button><Button variant="ghost" size="icon" onClick={() => handleDelete((c as unknown as CustomerData).id)}><Trash2 className="size-4 text-red-500" /></Button></div>)}
      />
      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title="Customer Details" size="lg">
        {viewCustomer && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-primary/5 text-xl font-bold text-primary">{viewCustomer.name?.charAt(0)?.toUpperCase()}</div>
              <div><h3 className="text-lg font-semibold">{viewCustomer.name}</h3><p className="text-sm text-muted-foreground">{viewCustomer.email}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[["Name", viewCustomer.name], ["Email", viewCustomer.email], ["Phone", viewCustomer.phone || "-"], ["Type", viewCustomer.type || "-"], ["Tier", viewCustomer.tier || "-"], ["Status", viewCustomer.status], ["Total Spent", formatCurrency(viewCustomer.totalSpent || 0)], ["Total Orders", String(viewCustomer.totalOrders || 0)], ["Client", viewCustomer.client?.name || "-"]].map(([l, v]) => (<div key={l} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v}</p></div>))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
