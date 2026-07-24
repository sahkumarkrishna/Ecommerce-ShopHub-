import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, ArrowRight, Target, Users, TrendingUp, CheckCircle2 } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface Lead {
  id: number
  name: string
  company?: string
  email?: string
  phone?: string
  status: string
  source?: string
  estimatedValue?: number
  notes?: string
  assignedToName?: string
  created_at: string
}

interface LeadStats {
  total?: number
  active?: number
  converted?: number
  conversionRate?: number
}

const FALLBACK: Lead[] = [
  { id: 1, name: "Raj Industries", company: "Raj Group", phone: "+919876543220", status: "new", source: "field_visit", estimatedValue: 250000, created_at: "2026-07-23" },
  { id: 2, name: "Sai Traders", company: "Sai Enterprises", phone: "+919876543221", status: "contacted", source: "referral", estimatedValue: 150000, created_at: "2026-07-22" },
  { id: 3, name: "Metro Supplies", company: "Metro Corp", email: "metro@email.com", phone: "+919876543222", status: "qualified", source: "cold_call", estimatedValue: 500000, created_at: "2026-07-20" },
  { id: 4, name: "Quick Mart", phone: "+919876543223", status: "proposal", source: "field_visit", estimatedValue: 80000, created_at: "2026-07-18" },
]

export default function FSOLeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [search, setSearch] = useState("")
  const [stats, setStats] = useState<LeadStats>({})
  const [viewLead, setViewLead] = useState<Lead | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: "", company: "", email: "", phone: "", source: "field_visit", estimatedValue: "", notes: "" })

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      if (search) params.set("search", search)
      const res = await api.get<{ data: Lead[]; total: number; totalPages: number }>(`/leads/my?${params.toString()}`)
      setLeads(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setLeads(FALLBACK)
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, search])

  useEffect(() => { fetchLeads() }, [fetchLeads])

  useEffect(() => {
    api.get<{ data: LeadStats }>("/leads/stats").then((res) => setStats(res.data as any)).catch(() => setStats({ total: 12, active: 8, converted: 3, conversionRate: 25 }))
  }, [])

  const handleCreate = async () => {
    if (!form.name) { toast("Name is required", "error"); return }
    try {
      await api.post("/leads", { name: form.name, company: form.company, email: form.email, phone: form.phone, source: form.source, estimatedValue: form.estimatedValue ? Number(form.estimatedValue) : undefined, notes: form.notes })
      toast("Lead created", "success")
      setShowCreate(false)
      setForm({ name: "", company: "", email: "", phone: "", source: "field_visit", estimatedValue: "", notes: "" })
      fetchLeads()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create lead", "error")
    }
  }

  const convertLead = async (id: number) => {
    if (!confirm("Convert this lead to a customer?")) return
    try {
      await api.post(`/leads/${id}/convert`)
      toast("Lead converted", "success")
      fetchLeads()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to convert lead", "error")
    }
  }

  const columns: Column<Lead>[] = [
    { key: "name", label: "Lead", render: (l) => (
      <div>
        <p className="text-sm font-semibold">{l.name}</p>
        {l.company && <p className="text-[10px] text-muted-foreground">{l.company}</p>}
      </div>
    )},
    { key: "phone", label: "Phone", render: (l) => <span className="text-sm">{l.phone || "-"}</span> },
    { key: "status", label: "Status", render: (l) => <StatusBadge status={l.status} /> },
    { key: "estimatedValue", label: "Value", render: (l) => l.estimatedValue ? <span className="font-semibold">{formatCurrency(l.estimatedValue)}</span> : "-" },
    { key: "source", label: "Source", render: (l) => <span className="text-sm capitalize">{(l.source || "").replace(/_/g, " ")}</span> },
    { key: "created_at", label: "Date", render: (l) => formatDate(l.created_at) },
  ]

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard title="Total Leads" value={stats.total || leads.length} icon={Target} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Active" value={stats.active || 0} icon={Users} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Converted" value={stats.converted || 0} icon={CheckCircle2} iconBg="bg-emerald-100 text-emerald-600" />
        <StatCard title="Conversion Rate" value={`${stats.conversionRate || 0}%`} icon={TrendingUp} iconBg="bg-violet-100 text-violet-600" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My Leads</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} leads</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Add Lead
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <input className={INPUT + " pl-9"} placeholder="Search leads..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className={INPUT + " sm:w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="proposal">Proposal</option>
          <option value="negotiation">Negotiation</option>
          <option value="converted">Converted</option>
          <option value="lost">Lost</option>
        </select>
      </div>

      <DataTable columns={columns} data={leads} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const l = r as unknown as Lead
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewLead(l)}><Eye className="size-4" /></Button>
              {l.status !== "converted" && l.status !== "lost" && (
                <Button variant="ghost" size="icon" onClick={() => convertLead(l.id)}><ArrowRight className="size-4 text-emerald-500" /></Button>
              )}
            </div>
          )
        }}
      />

      {/* View lead */}
      <Modal open={!!viewLead} onClose={() => setViewLead(null)} title="Lead Details">
        {viewLead && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold">{viewLead.name}</p>
                {viewLead.company && <p className="text-xs text-muted-foreground">{viewLead.company}</p>}
              </div>
              <StatusBadge status={viewLead.status} />
            </div>
            <div className="space-y-2">
              {viewLead.phone && <div className="rounded-lg bg-gray-50 p-2.5 text-sm">Phone: {viewLead.phone}</div>}
              {viewLead.email && <div className="rounded-lg bg-gray-50 p-2.5 text-sm">Email: {viewLead.email}</div>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-gray-50 p-2.5"><p className="text-[10px] text-muted-foreground">Source</p><p className="text-sm font-medium capitalize">{(viewLead.source || "").replace(/_/g, " ")}</p></div>
              <div className="rounded-lg bg-gray-50 p-2.5"><p className="text-[10px] text-muted-foreground">Est. Value</p><p className="text-sm font-bold">{viewLead.estimatedValue ? formatCurrency(viewLead.estimatedValue) : "-"}</p></div>
            </div>
            {viewLead.notes && <div className="rounded-lg bg-gray-50 p-2.5"><p className="text-[10px] text-muted-foreground mb-1">Notes</p><p className="text-sm">{viewLead.notes}</p></div>}
            {viewLead.status !== "converted" && viewLead.status !== "lost" && (
              <Button className="w-full" onClick={() => { convertLead(viewLead.id); setViewLead(null) }}>
                <ArrowRight className="size-4" /> Convert to Customer
              </Button>
            )}
          </div>
        )}
      </Modal>

      {/* Create lead */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Lead">
        <div className="space-y-3">
          <div>
            <label className={LABEL}>Name *</label>
            <Input className={INPUT} placeholder="Lead or company name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Company</label>
              <Input className={INPUT} placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </div>
            <div>
              <label className={LABEL}>Phone</label>
              <Input className={INPUT} placeholder="+91..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={LABEL}>Email</label>
            <Input className={INPUT} type="email" placeholder="email@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Source</label>
              <select className={INPUT} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option value="field_visit">Field Visit</option>
                <option value="referral">Referral</option>
                <option value="cold_call">Cold Call</option>
                <option value="website">Website</option>
                <option value="social_media">Social Media</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>Est. Value (₹)</label>
              <Input className={INPUT} type="number" placeholder="0" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={LABEL}>Notes</label>
            <textarea className={INPUT + " min-h-[60px] resize-none"} placeholder="Notes about this lead..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <Button className="w-full" onClick={handleCreate}>Add Lead</Button>
        </div>
      </Modal>
    </div>
  )
}
