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

interface CustomerAddress {
  id: number
  name: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  postalCode: string
  country: string
  type: string
  isDefault: boolean
}

interface PaymentMethod {
  id: string
  type: string
  last4?: string
  brand?: string
  upiId?: string
  label?: string
  isDefault?: boolean
}

interface CustomerData {
  id: number
  name: string
  email: string
  phone?: string
  type?: string
  tier?: string
  status: string
  totalSpent?: number
  totalOrders?: number
  avatar?: string | null
  dateOfBirth?: string | null
  gender?: string | null
  savedPaymentMethods?: PaymentMethod[]
  addresses?: CustomerAddress[]
  client?: { name: string; company?: string } | null
  fieldSalesOfficer?: { name: string } | null
}

const FALLBACK: CustomerData[] = [
  { id: 1, name: "Acme Corp", email: "info@acme.com", phone: "+91 9876543220", type: "wholesale", tier: "gold", status: "active", totalSpent: 450000, client: { name: "Rajesh Kumar", company: "Tech Solutions" } },
  { id: 2, name: "Global Traders", email: "contact@global.com", phone: "+91 9876543221", type: "distributor", tier: "platinum", status: "active", totalSpent: 890000, client: { name: "Priya Singh" } },
  { id: 3, name: "Retail Plus", email: "orders@retail.com", phone: "+91 9876543222", type: "retail", tier: "silver", status: "active", totalSpent: 210000, client: { name: "Amit Patel" } },
  { id: 4, name: "Metro Supplies", email: "hello@metro.com", phone: "+91 9876543223", type: "wholesale", tier: "bronze", status: "inactive", totalSpent: 56000, client: { name: "Neha Sharma" } },
  { id: 5, name: "Bright Industries", email: "info@bright.com", phone: "+91 9876543224", type: "institutional", tier: "gold", status: "active", totalSpent: 340000, client: { name: "Vikram Mehta" } },
]

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [viewCustomer, setViewCustomer] = useState<CustomerData | null>(null)
  const [_viewLoading, setViewLoading] = useState(false)

  const fetchCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      if (statusFilter) params.set("status", statusFilter)
      if (typeFilter) params.set("type", typeFilter)
      const res = await api.get<{ data: CustomerData[]; total: number; totalPages: number }>(`/admin/customers?${params.toString()}`)
      setCustomers(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setCustomers(FALLBACK)
      setTotal(5)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, typeFilter])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this customer?")) return
    try {
      await api.delete(`/admin/customers/${id}`)
      toast("Customer deleted", "success")
      fetchCustomers()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const handleViewCustomer = async (c: CustomerData) => {
    setViewLoading(true)
    try {
      const res = await api.get<{ data: CustomerData }>(`/admin/customers/${c.id}`)
      setViewCustomer(res.data as any)
    } catch {
      setViewCustomer(c)
    } finally {
      setViewLoading(false)
    }
  }

  const columns: Column<CustomerData>[] = [
    { key: "name", label: "Customer", render: (c) => (
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">{c.name?.charAt(0).toUpperCase()}</div>
        <span className="font-medium">{c.name}</span>
      </div>
    )},
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "type", label: "Type", render: (c) => c.type ? <StatusBadge status={c.type} /> : "-" },
    { key: "tier", label: "Tier", render: (c) => c.tier ? <StatusBadge status={c.tier} /> : "-" },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "totalSpent", label: "Spent", render: (c) => <span className="font-semibold">{formatCurrency(c.totalSpent || 0)}</span> },
  ]

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
        <p className="text-sm text-muted-foreground">CRM - Manage all B2B and retail customers</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search customers..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} />
        </div>
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="blocked">Blocked</option>
          <option value="lead">Lead</option>
        </select>
        <select className={INPUT + " w-auto"} value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}>
          <option value="">All Types</option>
          <option value="retail">Retail</option>
          <option value="wholesale">Wholesale</option>
          <option value="distributor">Distributor</option>
          <option value="institutional">Institutional</option>
        </select>
      </div>

      <DataTable columns={columns} data={customers} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(c) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => handleViewCustomer(c as unknown as CustomerData)}><Eye className="size-4" /></Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete((c as unknown as CustomerData).id)}><Trash2 className="size-4 text-red-500" /></Button>
          </div>
        )}
      />

      <Modal open={!!viewCustomer} onClose={() => setViewCustomer(null)} title="Customer Details" size="lg">
        {viewCustomer && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-primary/5 text-2xl font-bold text-primary overflow-hidden border-2 border-white shadow">
                {viewCustomer.avatar ? (
                  <img src={viewCustomer.avatar} alt={viewCustomer.name} className="size-full object-cover" />
                ) : (
                  viewCustomer.name?.charAt(0)?.toUpperCase() || "?"
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold">{viewCustomer.name}</h3>
                <p className="text-sm text-muted-foreground">{viewCustomer.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[["Name", viewCustomer.name], ["Email", viewCustomer.email], ["Phone", viewCustomer.phone || "-"], ["Type", viewCustomer.type || "-"], ["Tier", viewCustomer.tier || "-"], ["Status", viewCustomer.status], ["Total Spent", formatCurrency(viewCustomer.totalSpent || 0)], ["Total Orders", String(viewCustomer.totalOrders || 0)], ["Gender", viewCustomer.gender || "-"], ["Date of Birth", viewCustomer.dateOfBirth ? new Date(viewCustomer.dateOfBirth).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" }) : "-"], ["Client", viewCustomer.client?.name || "-"], ["Client Company", viewCustomer.client?.company || "-"], ["Assigned FSO", viewCustomer.fieldSalesOfficer?.name || "-"]].map(([l, v]) => (
                <div key={l} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v}</p></div>
              ))}
            </div>

            {viewCustomer.addresses && viewCustomer.addresses.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Addresses</h4>
                <div className="space-y-2">
                  {viewCustomer.addresses.map((addr) => (
                    <div key={addr.id} className={`rounded-lg border p-3 text-sm ${addr.isDefault ? "border-primary/30 bg-primary/5" : "border-gray-100"}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">{addr.name || "Address"}</span>
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 uppercase">{addr.type}</span>
                        {addr.isDefault && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">Default</span>}
                      </div>
                      <p className="text-xs text-gray-600">{addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ""}</p>
                      <p className="text-xs text-gray-600">{[addr.city, addr.state, addr.postalCode].filter(Boolean).join(", ")}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewCustomer.savedPaymentMethods && viewCustomer.savedPaymentMethods.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2">Payment Methods</h4>
                <div className="space-y-2">
                  {viewCustomer.savedPaymentMethods.map((pm) => (
                    <div key={pm.id} className={`flex items-center gap-3 rounded-lg border p-3 text-sm ${pm.isDefault ? "border-primary/30 bg-primary/5" : "border-gray-100"}`}>
                      <span className="text-lg">{pm.type === "card" ? "💳" : pm.type === "upi" ? "📱" : "💰"}</span>
                      <div>
                        <p className="font-medium">
                          {pm.type === "card" ? `${pm.brand || "Card"} ending ${pm.last4 || "****"}` : pm.type === "upi" ? pm.upiId : pm.type}
                        </p>
                        {pm.label && <p className="text-xs text-muted-foreground">{pm.label}</p>}
                      </div>
                      {pm.isDefault && <span className="ml-auto rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">Default</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
