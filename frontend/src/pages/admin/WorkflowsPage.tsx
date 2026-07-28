import { useEffect, useState, useCallback } from "react"
import DataTable, { type Column } from "@/components/dashboard/DataTable"
import StatusBadge, { formatDate } from "@/components/dashboard/StatusBadge"
import Modal from "@/components/dashboard/Modal"
import { Button } from "@/components/ui/button"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Trash2, ClipboardList, Pause, Play } from "lucide-react"

const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface WorkflowData {
  id: number
  name: string
  type: string
  status: string
  description?: string
  stepsCount?: number
  triggerCount?: number
  trigger_event?: string
  createdBy?: { name: string; email?: string } | null
  created_at: string
}

const FALLBACK: WorkflowData[] = [
  { id: 1, name: "New Order Processing", type: "custom", status: "active", description: "Automated order validation and assignment", stepsCount: 5, triggerCount: 1240, created_at: "2026-01-15" },
  { id: 2, name: "Commission Approval", type: "commission", status: "active", description: "Multi-step commission review and approval", stepsCount: 3, triggerCount: 890, created_at: "2026-02-20" },
  { id: 3, name: "Customer Onboarding", type: "crm_followup", status: "active", description: "New customer welcome and setup sequence", stepsCount: 4, triggerCount: 340, created_at: "2026-03-10" },
  { id: 4, name: "Payment Reconciliation", type: "escalation", status: "inactive", description: "Automated payment matching and reconciliation", stepsCount: 6, triggerCount: 560, created_at: "2026-04-05" },
]

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowData[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [viewWorkflow, setViewWorkflow] = useState<WorkflowData | null>(null)

  const fetchWorkflows = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (search) params.set("search", search)
      const res = await api.get<{ data: any[]; total: number; totalPages: number }>(`/workflows?${params.toString()}`)
      const mapped = (res.data || []).map((w: any) => {
        const stepsArr = typeof w.steps === 'string' ? JSON.parse(w.steps || '[]') : (Array.isArray(w.steps) ? w.steps : [])
        return {
          ...w,
          stepsCount: stepsArr.length,
          triggerCount: w.trigger_count || 0,
        }
      })
      setWorkflows(mapped)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setWorkflows(FALLBACK)
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => { fetchWorkflows() }, [fetchWorkflows])

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this workflow?")) return
    try {
      await api.delete(`/workflows/${id}`)
      toast("Workflow deleted", "success")
      fetchWorkflows()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to delete", "error")
    }
  }

  const toggleStatus = async (w: WorkflowData) => {
    const newStatus = w.status === "active" ? "inactive" : "active"
    try {
      await api.put(`/workflows/${w.id}`, { status: newStatus })
      toast(`Workflow ${newStatus === "active" ? "activated" : "paused"}`, "success")
      fetchWorkflows()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to update", "error")
    }
  }

  const columns: Column<WorkflowData>[] = [
    { key: "name", label: "Workflow", render: (w) => (
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-lg bg-purple-100"><ClipboardList className="size-4 text-purple-600" /></div>
        <div><p className="font-medium">{w.name}</p><p className="text-xs text-muted-foreground line-clamp-1">{w.description || "No description"}</p></div>
      </div>
    )},
    { key: "type", label: "Type", render: (w) => <StatusBadge status={w.type.replace(/_/g, " ")} /> },
    { key: "stepsCount", label: "Steps", render: (w) => String(w.stepsCount || 0) },
    { key: "triggerCount", label: "Triggers", render: (w) => String(w.triggerCount || 0) },
    { key: "status", label: "Status", render: (w) => <StatusBadge status={w.status} /> },
    { key: "created_at", label: "Created", render: (w) => formatDate(w.created_at) },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Workflows</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">{total} workflows</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <input className={INPUT + " pl-9"} placeholder="Search workflows..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
      </div>

      <DataTable columns={columns} data={workflows} total={total} totalPages={totalPages} currentPage={page} onPageChange={setPage} loading={loading}
        actions={(r) => {
          const w = r as unknown as WorkflowData
          return (
            <div className="flex items-center justify-end gap-1">
              <Button variant="ghost" size="icon" onClick={() => toggleStatus(w)} title={w.status === "active" ? "Pause" : "Activate"}>
                {w.status === "active" ? <Pause className="size-4 text-amber-500" /> : <Play className="size-4 text-emerald-500" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setViewWorkflow(w)}><ClipboardList className="size-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(w.id)}><Trash2 className="size-4 text-red-500" /></Button>
            </div>
          )
        }}
      />

      <Modal open={!!viewWorkflow} onClose={() => setViewWorkflow(null)} title="Workflow Details">
        {viewWorkflow && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-lg font-bold">{viewWorkflow.name}</p>
              <StatusBadge status={viewWorkflow.status} />
            </div>
            {viewWorkflow.description && <p className="text-sm text-gray-500">{viewWorkflow.description}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{viewWorkflow.stepsCount || 0}</p><p className="text-[10px] text-muted-foreground">Steps</p></div>
              <div className="rounded-xl bg-gray-50 p-3 text-center"><p className="text-2xl font-bold">{viewWorkflow.triggerCount || 0}</p><p className="text-[10px] text-muted-foreground">Triggers</p></div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3"><span className="text-sm text-gray-600">Type</span><StatusBadge status={(viewWorkflow.type || "").replace(/_/g, " ")} /></div>
            <div className="flex items-center justify-between rounded-xl bg-gray-50 p-3"><span className="text-sm text-gray-600">Created</span><span className="text-sm font-medium">{formatDate(viewWorkflow.created_at)}</span></div>
          </div>
        )}
      </Modal>

    </div>
  )
}
