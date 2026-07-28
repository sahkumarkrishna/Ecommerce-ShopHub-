import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import { formatCurrency } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { Eye, Search, Users, ShoppingCart, IndianRupee } from "lucide-react"
import StatCard from "@/components/dashboard/StatCard"

interface SellerData {
  id: number; name: string; email: string; phone?: string; company_name?: string; company_phone?: string; company_email?: string; status?: string; created_at: string
  totalOrders?: number; totalRevenue?: number; totalCustomers?: number
}

export default function FSOSellersPage() {
  const [sellers, setSellers] = useState<SellerData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [viewSeller, setViewSeller] = useState<SellerData | null>(null)

  const fetchSellers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      const res = await api.get<{ data: SellerData[]; total: number; totalPages: number }>(`/fso/sellers?${params.toString()}`)
      setSellers(res.data as any); setTotal(res.total); setTotalPages(res.totalPages)
    } catch { setSellers([]); setTotal(0); setTotalPages(1) } finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { fetchSellers() }, [fetchSellers])

  const totalRevenue = sellers.reduce((s, sel) => s + Number(sel.totalRevenue || 0), 0)
  const totalOrders = sellers.reduce((s, sel) => s + Number(sel.totalOrders || 0), 0)

  const columns: Column<SellerData>[] = [
    { key: "name", label: "Client/Seller", render: (s) => (<div className="flex items-center gap-2"><div className="flex size-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-600">{s.name?.charAt(0).toUpperCase()}</div><div><span className="font-medium">{s.name}</span>{s.company_name && <p className="text-[11px] text-gray-500">{s.company_name}</p>}</div></div>) },
    { key: "email", label: "Email" },
    { key: "phone", label: "Phone" },
    { key: "totalOrders", label: "Orders", render: (s) => <span className="font-semibold">{s.totalOrders || 0}</span> },
    { key: "totalRevenue", label: "Revenue", render: (s) => <span className="font-semibold">{formatCurrency(s.totalRevenue || 0)}</span> },
    { key: "totalCustomers", label: "Customers", render: (s) => <span className="font-semibold">{s.totalCustomers || 0}</span> },
  ]

  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold tracking-tight">Clients / Sellers</h1><p className="text-sm text-muted-foreground">Browse your assigned clients and their performance</p></div>
      <div className="grid grid-cols-3 gap-3">
        <StatCard title="Total Clients" value={String(total)} icon={Users} iconBg="bg-violet-100 text-violet-600" />
        <StatCard title="Total Orders" value={String(totalOrders)} icon={ShoppingCart} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Total Revenue" value={formatCurrency(totalRevenue)} icon={IndianRupee} iconBg="bg-emerald-100 text-emerald-600" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input placeholder="Search clients..." className="pl-9 h-9" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPage(1)} /></div>
      </div>
      <DataTable columns={columns} data={sellers} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(s) => (<div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" onClick={() => setViewSeller(s as unknown as SellerData)}><Eye className="size-4" /></Button></div>)}
      />
      <Modal open={!!viewSeller} onClose={() => setViewSeller(null)} title="Client Details" size="lg">
        {viewSeller && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-primary/5 text-xl font-bold text-primary">{viewSeller.name?.charAt(0)?.toUpperCase()}</div>
              <div><h3 className="text-lg font-semibold">{viewSeller.name}</h3><p className="text-sm text-muted-foreground">{viewSeller.company_name || viewSeller.email}</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[["Name", viewSeller.name], ["Email", viewSeller.email], ["Phone", viewSeller.phone || "-"], ["Company", viewSeller.company_name || "-"], ["Company Phone", viewSeller.company_phone || "-"], ["Company Email", viewSeller.company_email || "-"], ["Total Orders", String(viewSeller.totalOrders || 0)], ["Total Revenue", formatCurrency(viewSeller.totalRevenue || 0)], ["Total Customers", String(viewSeller.totalCustomers || 0)]].map(([l, v]) => (<div key={l} className="space-y-1"><p className="text-xs text-muted-foreground">{l}</p><p className="text-sm font-medium">{v}</p></div>))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
