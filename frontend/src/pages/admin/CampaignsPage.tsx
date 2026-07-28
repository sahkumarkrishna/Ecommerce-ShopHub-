import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatCurrency, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Eye, Trash2, Pause, Play, Send, Calendar } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface CampaignData {
  id: number
  name: string
  status: string
  type?: string
  subject?: string
  message?: string
  budget?: number
  spent?: number
  impressions?: number
  clicks?: number
  conversions?: number
  startDate?: string
  endDate?: string
  created_at: string
}

const FALLBACK: CampaignData[] = [
  { id: 1, name: "Summer Sale 2026", status: "active", type: "promotion", subject: "Summer Deals!", message: "Get up to 50% off on selected items.", budget: 50000, spent: 32000, impressions: 45000, clicks: 3200, conversions: 120, startDate: "2026-06-01", endDate: "2026-08-31", created_at: "2026-06-01" },
  { id: 2, name: "New Client Onboarding", status: "active", type: "welcome", subject: "Welcome!", message: "Thank you for joining SalesHub.", budget: 20000, spent: 8500, impressions: 12000, clicks: 1800, conversions: 45, startDate: "2026-07-01", endDate: "2026-12-31", created_at: "2026-07-01" },
  { id: 3, name: "FSO Referral Bonus", status: "completed", type: "referral", subject: "Refer & Earn", message: "Earn bonuses for every referral.", budget: 30000, spent: 28000, conversions: 89, startDate: "2026-01-01", endDate: "2026-06-30", created_at: "2026-01-01" },
]

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("")
  const [viewCampaign, setViewCampaign] = useState<CampaignData | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: "", type: "promotion", subject: "", message: "", budget: "", startDate: "", endDate: "" })

  const fetchCampaigns = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter) params.set("status", statusFilter)
      const res = await api.get<{ data: CampaignData[]; total: number; totalPages: number }>(`/campaigns?${params.toString()}`)
      setCampaigns(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setCampaigns(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter])

  useEffect(() => { fetchCampaigns() }, [fetchCampaigns])

  const handleCreate = async () => {
    if (!form.name) { toast("Name is required", "error"); return }
    try {
      await api.post("/campaigns", { ...form, budget: Number(form.budget) || 0 })
      toast("Campaign created", "success")
      setShowCreate(false)
      setForm({ name: "", type: "promotion", subject: "", message: "", budget: "", startDate: "", endDate: "" })
      fetchCampaigns()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to create", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this campaign?")) return
    try {
      await api.delete(`/campaigns/${id}`)
      toast("Campaign deleted", "success")
      fetchCampaigns()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const togglePause = async (c: CampaignData) => {
    const endpoint = c.status === "running" ? "pause" : "resume"
    try {
      await api.put(`/campaigns/${c.id}/${endpoint}`)
      toast(`Campaign ${endpoint}d`, "success")
      fetchCampaigns()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed", "error")
    }
  }

  const launchCampaign = async (id: number) => {
    try {
      await api.put(`/campaigns/${id}/schedule`)
      toast("Campaign scheduled", "success")
      fetchCampaigns()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed", "error")
    }
  }

  const totalBudget = campaigns.reduce((s, c) => s + (c.budget || 0), 0)
  const totalSpent = campaigns.reduce((s, c) => s + (c.spent || 0), 0)
  const totalConversions = campaigns.reduce((s, c) => s + (c.conversions || 0), 0)

  const columns: Column<CampaignData>[] = [
    { key: "name", label: "Campaign", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "type", label: "Type", render: (c) => c.type ? <StatusBadge status={c.type} /> : "-" },
    { key: "budget", label: "Budget", render: (c) => formatCurrency(c.budget || 0) },
    { key: "spent", label: "Spent", render: (c) => formatCurrency(c.spent || 0) },
    { key: "conversions", label: "Conv.", render: (c) => String(c.conversions || 0) },
    { key: "status", label: "Status", render: (c) => <StatusBadge status={c.status} /> },
    { key: "startDate", label: "Start", render: (c) => formatDate(c.startDate || "") },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Campaigns</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} campaigns</p>
        </div>
        
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard title="Total Budget" value={formatCurrency(totalBudget)} icon={Calendar} iconBg="bg-blue-100 text-blue-600" />
        <StatCard title="Total Spent" value={formatCurrency(totalSpent)} icon={Send} iconBg="bg-amber-100 text-amber-600" />
        <StatCard title="Conversions" value={String(totalConversions)} icon={Eye} iconBg="bg-emerald-100 text-emerald-600" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select className={INPUT + " w-auto"} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="running">Running</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <DataTable columns={columns} data={campaigns} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const c = r as unknown as CampaignData
          return (
            <div className="flex items-center justify-end gap-1">
              {(c.status === "running" || c.status === "paused") && (
                <Button variant="ghost" size="icon" onClick={() => togglePause(c)} title={c.status === "running" ? "Pause" : "Resume"}>
                  {c.status === "running" ? <Pause className="size-4 text-amber-500" /> : <Play className="size-4 text-emerald-500" />}
                </Button>
              )}
              {c.status === "draft" && (
                <Button variant="ghost" size="icon" onClick={() => launchCampaign(c.id)} title="Launch"><Send className="size-4 text-blue-500" /></Button>
              )}
              <Button variant="ghost" size="icon" onClick={() => setViewCampaign(c)}><Eye className="size-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}><Trash2 className="size-4 text-red-500" /></Button>
            </div>
          )
        }}
      />

      <Modal open={!!viewCampaign} onClose={() => setViewCampaign(null)} title="Campaign Details" size="lg">
        {viewCampaign && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold">{viewCampaign.name}</p>
              <StatusBadge status={viewCampaign.status} />
            </div>
            {viewCampaign.subject && <div className="rounded-xl bg-gray-50 p-3"><p className="text-[10px] font-medium text-muted-foreground">Subject</p><p className="text-sm font-medium">{viewCampaign.subject}</p></div>}
            {viewCampaign.message && <div className="rounded-xl bg-gray-50 p-3"><p className="text-[10px] font-medium text-muted-foreground">Message</p><p className="text-sm">{viewCampaign.message}</p></div>}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{formatCurrency(viewCampaign.budget || 0)}</p><p className="text-[10px] text-muted-foreground">Budget</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{formatCurrency(viewCampaign.spent || 0)}</p><p className="text-[10px] text-muted-foreground">Spent</p></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-xl font-bold">{(viewCampaign.impressions || 0).toLocaleString()}</p><p className="text-[10px] text-muted-foreground">Impressions</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-xl font-bold">{(viewCampaign.clicks || 0).toLocaleString()}</p><p className="text-[10px] text-muted-foreground">Clicks</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-xl font-bold">{viewCampaign.conversions || 0}</p><p className="text-[10px] text-muted-foreground">Conversions</p></div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3"><span className="text-sm text-gray-600">Period</span><span className="text-sm font-medium">{formatDate(viewCampaign.startDate || "")} - {formatDate(viewCampaign.endDate || "")}</span></div>
          </div>
        )}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Campaign">
        <div className="space-y-3">
          <div>
            <label className={LABEL}>Name *</label>
            <Input className={INPUT} placeholder="Campaign name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Type</label>
              <select className={INPUT} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="promotion">Promotion</option>
                <option value="welcome">Welcome</option>
                <option value="referral">Referral</option>
                <option value="retention">Retention</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>Budget</label>
              <Input className={INPUT} type="number" placeholder="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={LABEL}>Subject</label>
            <Input className={INPUT} placeholder="Campaign subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Message</label>
            <textarea className={INPUT + " min-h-[60px] resize-none"} placeholder="Campaign message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={LABEL}>Start Date</label><Input className={INPUT} type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><label className={LABEL}>End Date</label><Input className={INPUT} type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
          <Button className="w-full" onClick={handleCreate}>Create Campaign</Button>
        </div>
      </Modal>
    </div>
  )
}
