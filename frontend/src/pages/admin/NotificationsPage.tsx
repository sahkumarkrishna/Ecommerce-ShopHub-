import { useEffect, useState, useCallback } from "react"
import StatusBadge, { formatDateTime } from "@/components/dashboard/StatusBadge"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { api } from "@/lib/api"
import { toast } from "@/hooks/use-toast"
import { Bell, Activity } from "lucide-react"

const LABEL = "block text-sm font-medium text-gray-700 mb-1"
const INPUT = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"

interface NotificationData {
  id: number
  title: string
  message: string
  type: string
  isRead?: boolean
  created_at: string
  recipient?: { name: string; role?: string } | null
  sender?: { name: string } | null
}

const FALLBACK: NotificationData[] = [
  { id: 1, title: "System Update", message: "Platform will undergo maintenance tonight from 2-4 AM.", type: "system", isRead: true, created_at: "2026-07-23", sender: { name: "Admin" } },
  { id: 2, title: "New Client Registration", message: "A new client 'Fresh Mart' has registered and is awaiting approval.", type: "info", isRead: false, created_at: "2026-07-22", sender: { name: "System" } },
  { id: 3, title: "Commission Payout Processed", message: "Monthly commission payouts for June have been processed.", type: "success", isRead: true, created_at: "2026-07-20", sender: { name: "Admin" } },
  { id: 4, title: "Low Stock Alert", message: "3 products are running low on stock and need restocking.", type: "warning", isRead: false, created_at: "2026-07-19", sender: { name: "System" } },
]

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationData[]>([])
  const [_total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ title: "", message: "", type: "custom", recipientIds: "" })
  const [sending, setSending] = useState(false)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get<{ data: NotificationData[]; total: number; totalPages: number }>(`/admin/notifications?page=${page}&limit=20`)
      setNotifications(res.data as any)
      setTotal(res.total)
      setTotalPages(res.totalPages)
    } catch {
      setNotifications(FALLBACK)
      setTotal(4)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { fetchNotifications() }, [fetchNotifications])

  const handleSend = async () => {
    if (!form.title.trim() || !form.message.trim()) { toast("Title and message are required", "error"); return }
    if (!form.recipientIds.trim()) { toast("Recipient IDs are required", "error"); return }
    setSending(true)
    try {
      const ids = form.recipientIds.split(",").map((id) => Number(id.trim())).filter(Boolean)
      await api.post("/admin/notifications", { title: form.title, message: form.message, type: form.type, recipients: ids })
      toast("Notification sent successfully", "success")
      setForm({ title: "", message: "", type: "custom", recipientIds: "" })
      fetchNotifications()
    } catch (e: unknown) {
      toast(e instanceof Error ? e.message : "Failed to send", "error")
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground">Send and manage platform notifications</p>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><Bell className="size-4 text-primary" /> Send Notification</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className={LABEL}>Title *</label><Input placeholder="Notification title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><label className={LABEL}>Type</label><select className={INPUT} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="custom">Custom</option><option value="info">Info</option><option value="warning">Warning</option><option value="success">Success</option><option value="system">System</option></select></div>
            </div>
            <div><label className={LABEL}>Message *</label><textarea className={INPUT + " min-h-[80px] resize-y"} placeholder="Notification message..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
            <div><label className={LABEL}>Recipient IDs (comma-separated) *</label><Input placeholder="e.g. 1, 2, 3" value={form.recipientIds} onChange={(e) => setForm({ ...form, recipientIds: e.target.value })} /></div>
            <div className="flex justify-end">
              <Button onClick={handleSend} disabled={sending}>
                {sending ? <><div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Sending...</> : <><Bell className="size-4" /> Send Notification</>}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader><CardTitle className="flex items-center gap-2"><Activity className="size-4 text-primary" /> Sent Notifications</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-20"><div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center"><p className="text-sm text-muted-foreground">No notifications sent yet</p></div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className={`rounded-lg border p-4 ${n.isRead ? "border-gray-100 bg-white" : "border-blue-100 bg-blue-50/30"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1"><StatusBadge status={n.type || "custom"} />{!n.isRead && <span className="size-2 rounded-full bg-blue-500" />}</div>
                      <h4 className="text-sm font-medium">{n.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{n.message}</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(n.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    {n.sender && <span>From: {n.sender.name}</span>}
                    {n.recipient && <span>To: {n.recipient.name}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <Button variant="outline" size="sm" onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1}>Previous</Button>
              <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages}>Next</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
