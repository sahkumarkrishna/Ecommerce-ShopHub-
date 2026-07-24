import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatCard from "@/components/dashboard/StatCard"
import StatusBadge, { formatDateTime, formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Plus, Eye, Trash2, MapPin, Calendar, CheckCircle2 } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface Visit {
  id: number
  customerName: string
  customer_id?: number
  type: string
  status: string
  visitDate: string
  notes?: string
  outcome?: string
  location?: string
  nextFollowUp?: string
}

const FALLBACK: Visit[] = [
  { id: 1, customerName: "Rahul Sharma", type: "follow_up", status: "completed", visitDate: "2026-07-23T10:30:00", notes: "Discussed new product line, interested in bulk order", outcome: "positive", location: "Andheri West, Mumbai" },
  { id: 2, customerName: "Priya Patel", type: "delivery", status: "completed", visitDate: "2026-07-22T14:00:00", notes: "Delivered order ORD-4000", outcome: "positive", location: "Bandra East, Mumbai" },
  { id: 3, customerName: "Amit Kumar", type: "sales", status: "scheduled", visitDate: "2026-07-25T11:00:00", notes: "Initial product demo", outcome: "", location: "Thane" },
]

export default function FSOVisitsPage() {
  const [visits, setVisits] = useState<Visit[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<any>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [viewVisit, setViewVisit] = useState<Visit | null>(null)
  const [form, setForm] = useState({ customerId: "", customerName: "", type: "sales", visitDate: "", notes: "", location: "", outcome: "" })

  const fetchVisits = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: Visit[]; total: number; totalPages: number }>(`/fso/visits?page=${page}&limit=20`)
      setVisits(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setVisits(FALLBACK)
      setTotal(3)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { fetchVisits() }, [fetchVisits])

  useEffect(() => {
    api.get<{ data: any }>("/fso/visits/stats").then((res) => setStats(res.data)).catch(() => {})
  }, [])

  const handleCreate = async () => {
    if (!form.visitDate) {
      toast("Visit date is required", "error")
      return
    }
    try {
      await api.post("/fso/visits", {
        customer_id: form.customerId ? Number(form.customerId) : undefined,
        type: form.type,
        visitDate: form.visitDate,
        notes: form.notes,
        location: form.location,
        outcome: form.outcome,
      })
      toast("Visit logged", "success")
      setShowCreate(false)
      setForm({ customerId: "", customerName: "", type: "sales", visitDate: "", notes: "", location: "", outcome: "" })
      fetchVisits()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to log visit", "error")
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this visit?")) return
    try {
      await api.delete(`/fso/visits/${id}`)
      toast("Visit deleted", "success")
      fetchVisits()
    } catch {
      toast("Failed to delete visit", "error")
    }
  }

  const columns: Column<Visit>[] = [
    { key: "customerName", label: "Customer", render: (v) => <span className="font-medium">{v.customerName || "N/A"}</span> },
    { key: "type", label: "Type", render: (v) => <span className="capitalize text-sm">{v.type.replace(/_/g, " ")}</span> },
    { key: "status", label: "Status", render: (v) => <StatusBadge status={v.status} /> },
    { key: "visitDate", label: "Date", render: (v) => formatDate(v.visitDate) },
    { key: "location", label: "Location", render: (v) => v.location ? <span className="text-sm text-gray-600">{v.location}</span> : "-" },
    { key: "outcome", label: "Outcome", render: (v) => v.outcome ? <span className="capitalize text-sm">{v.outcome}</span> : "-" },
  ]

  return (
    <div className="space-y-4">
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard title="Total Visits" value={stats.totalVisits || 0} icon={MapPin} iconBg="bg-blue-100 text-blue-600" />
          <StatCard title="This Month" value={stats.thisMonth || 0} icon={Calendar} iconBg="bg-emerald-100 text-emerald-600" />
          <StatCard title="Completed" value={stats.completed || 0} icon={CheckCircle2} iconBg="bg-violet-100 text-violet-600" />
          <StatCard title="Scheduled" value={stats.scheduled || 0} icon={Calendar} iconBg="bg-amber-100 text-amber-600" />
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Visits</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} visits logged</p>
        </div>
        <Button size="sm" onClick={() => setShowCreate(true)} className="w-full sm:w-auto">
          <Plus className="size-4" /> Log Visit
        </Button>
      </div>

      <DataTable columns={columns} data={visits} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const v = r as unknown as Visit
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => setViewVisit(v)}><Eye className="size-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(v.id)}><Trash2 className="size-3.5 text-red-500" /></Button>
            </div>
          )
        }}
      />

      {/* View visit */}
      <Modal open={!!viewVisit} onClose={() => setViewVisit(null)} title="Visit Details">
        {viewVisit && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-bold">{viewVisit.customerName || "N/A"}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(viewVisit.visitDate)}</p>
              </div>
              <StatusBadge status={viewVisit.status} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-gray-50 p-2.5"><p className="text-[10px] text-muted-foreground">Type</p><p className="text-sm font-medium capitalize">{viewVisit.type.replace(/_/g, " ")}</p></div>
              <div className="rounded-lg bg-gray-50 p-2.5"><p className="text-[10px] text-muted-foreground">Outcome</p><p className="text-sm font-medium capitalize">{viewVisit.outcome || "-"}</p></div>
            </div>
            {viewVisit.location && (
              <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-2.5"><MapPin className="size-4 text-gray-400" /><span className="text-sm">{viewVisit.location}</span></div>
            )}
            {viewVisit.notes && (
              <div className="rounded-lg bg-gray-50 p-2.5"><p className="text-[10px] text-muted-foreground mb-1">Notes</p><p className="text-sm text-gray-700">{viewVisit.notes}</p></div>
            )}
          </div>
        )}
      </Modal>

      {/* Create visit */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Log Visit">
        <div className="space-y-3">
          <div>
            <label className={LABEL}>Customer Name</label>
            <Input className={INPUT} placeholder="Customer name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Visit Type *</label>
              <select className={INPUT} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="sales">Sales</option>
                <option value="follow_up">Follow Up</option>
                <option value="delivery">Delivery</option>
                <option value="support">Support</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={LABEL}>Date & Time *</label>
              <input className={INPUT} type="datetime-local" value={form.visitDate} onChange={(e) => setForm({ ...form, visitDate: e.target.value })} />
            </div>
          </div>
          <div>
            <label className={LABEL}>Location</label>
            <Input className={INPUT} placeholder="Address or area" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label className={LABEL}>Outcome</label>
            <select className={INPUT} value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })}>
              <option value="">Select outcome</option>
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Negative</option>
              <option value="no_response">No Response</option>
            </select>
          </div>
          <div>
            <label className={LABEL}>Notes</label>
            <textarea className={INPUT + " min-h-[60px] resize-none"} placeholder="Visit notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <Button className="w-full" onClick={handleCreate}>Log Visit</Button>
        </div>
      </Modal>
    </div>
  )
}
